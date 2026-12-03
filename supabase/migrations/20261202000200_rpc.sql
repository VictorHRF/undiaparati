-- ════════════════════════════════════════════════════════════════════
-- «Un día para ti» — Reglas de negocio y funciones RPC
--
-- public.udpt_transition() replica EXACTAMENTE src/domain/adventureRules.ts.
-- src/tests/sqlParity.test.ts ejecuta los mismos escenarios en ambos.
-- Las funciones udpt_* son internas (sin permiso para anon).
-- Las funciones expuestas son SECURITY DEFINER con search_path vacío,
-- referencias calificadas y validación de parámetros.
-- ════════════════════════════════════════════════════════════════════

-- ─────────────────────────── Constantes ───────────────────────────
create or replace function public.udpt_chapters() returns text[]
language sql immutable set search_path = '' as $$
  select array['welcome','breakfast','home','outdoor','lunch','dessert','final']
$$;

create or replace function public.udpt_home_activities() returns text[]
language sql immutable set search_path = '' as $$ select array['ping-pong','massage','mario-kart'] $$;

create or replace function public.udpt_activities() returns text[]
language sql immutable set search_path = '' as $$
  select array['breakfast','ping-pong','massage','mario-kart','outdoor','lunch','dessert','final']
$$;

create or replace function public.udpt_outdoor_options() returns text[]
language sql immutable set search_path = '' as $$ select array['bowling','go-karts','park-bike','mini-golf','board-games'] $$;

create or replace function public.udpt_food_options() returns text[]
language sql immutable set search_path = '' as $$ select array['pizza','sushi','kfc','carls-jr','wings'] $$;

create or replace function public.udpt_gifts() returns text[]
language sql immutable set search_path = '' as $$ select array['flowers','board-game','crocs','mario-keychain','final-gift'] $$;

create or replace function public.udpt_memory_folders() returns text[]
language sql immutable set search_path = '' as $$
  select array['welcome','breakfast','ping-pong','massage','mario-kart','outdoor','lunch','dessert','final','general']
$$;

create or replace function public.udpt_chapter_activities(p_chapter text) returns text[]
language sql immutable set search_path = '' as $$
  select case p_chapter
    when 'welcome' then array[]::text[]
    when 'home' then public.udpt_home_activities()
    else array[p_chapter]
  end
$$;

create or replace function public.udpt_chapter_of(p_activity text) returns text
language sql immutable set search_path = '' as $$
  select case when p_activity = any(public.udpt_home_activities()) then 'home' else p_activity end
$$;

create or replace function public.udpt_home_gift(p_activity text) returns text
language sql immutable set search_path = '' as $$
  select case p_activity when 'ping-pong' then 'board-game' when 'massage' then 'crocs' when 'mario-kart' then 'mario-keychain' end
$$;

create or replace function public.udpt_next_chapter(p_chapter text) returns text
language sql immutable set search_path = '' as $$
  select (public.udpt_chapters())[array_position(public.udpt_chapters(), p_chapter) + 1]
$$;

create or replace function public.udpt_memory_folder(p_chapter text, p_activity text) returns text
language sql immutable set search_path = '' as $$
  select case
    when p_activity = any(public.udpt_home_activities()) then p_activity
    when p_chapter = 'home' then 'general'
    else p_chapter
  end
$$;

-- ─────────────────────────── Utilidades ───────────────────────────
create or replace function public.udpt_raise(p_code text, p_message text) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception using errcode = 'P0001', message = p_code, detail = p_message;
end
$$;

create or replace function public.udpt_is_done(p_status text) returns boolean
language sql immutable set search_path = '' as $$ select coalesce(p_status in ('COMPLETED','SKIPPED'), false) $$;

create or replace function public.udpt_jnull(p jsonb) returns boolean
language sql immutable set search_path = '' as $$ select p is null or jsonb_typeof(p) = 'null' $$;

create or replace function public.udpt_is_int(p jsonb, p_min integer, p_max integer) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_typeof(p) = 'number' and (p #>> '{}') ~ '^-?[0-9]+$'
    and (p #>> '{}')::numeric between p_min and p_max, false)
$$;

create or replace function public.udpt_clean_text(p jsonb, p_max integer) returns text
language plpgsql set search_path = '' as $$
declare v text;
begin
  if public.udpt_jnull(p) then return ''; end if;
  if jsonb_typeof(p) <> 'string' then perform public.udpt_raise('INVALID_ACTION', 'Texto inválido.'); end if;
  v := regexp_replace(p #>> '{}', '^\s+|\s+$', '', 'g');
  if char_length(v) > p_max then perform public.udpt_raise('INVALID_ACTION', format('El texto supera %s caracteres.', p_max)); end if;
  return v;
end
$$;

-- ─────────────────────────── Estado inicial ───────────────────────────
-- ⚠️ Debe coincidir con src/domain/initialState.ts (comodines iniciales 2 y 1).
create or replace function public.udpt_initial_state() returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'schemaVersion', 1,
    'started', false, 'startedAt', null,
    'finished', false, 'finishedAt', null,
    'currentChapterId', 'welcome',
    'chapters', (select jsonb_object_agg(c, jsonb_build_object('status', case when c = 'welcome' then 'AVAILABLE' else 'LOCKED' end, 'completedAt', null))
                 from unnest(public.udpt_chapters()) c),
    'activities', (select jsonb_object_agg(a, jsonb_build_object('status', 'LOCKED', 'startedAt', null, 'completedAt', null))
                   from unnest(public.udpt_activities()) a),
    'currentActivityId', null,
    'home', jsonb_build_object('order', '[]'::jsonb),
    'outdoor', jsonb_build_object('deck', '[]'::jsonb, 'revealed', '[]'::jsonb, 'selected', null, 'confirmed', false,
                                  'wildcards', jsonb_build_object('granted', 2, 'used', 0)),
    'lunch', jsonb_build_object('selected', null, 'confirmed', false, 'history', '[]'::jsonb,
                                'wildcards', jsonb_build_object('granted', 1, 'used', 0)),
    'gifts', (select jsonb_object_agg(g, jsonb_build_object('status', 'LOCKED', 'unlockedAt', null, 'receivedAt', null))
              from unnest(public.udpt_gifts()) g),
    'receivedGiftOrder', '[]'::jsonb,
    'disabledActivities', '[]'::jsonb,
    'disabledFoodOptions', '[]'::jsonb,
    'settings', jsonb_build_object('showHintsBeforeReveal', true, 'activityDetails', '{}'::jsonb),
    'memoryEpoch', 0
  )
$$;

-- Validación estructural de un estado (respaldos importados).
create or replace function public.udpt_validate_state(v jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare k text;
begin
  if v is null or jsonb_typeof(v) <> 'object' or v ->> 'schemaVersion' is distinct from '1' then return false; end if;
  if jsonb_typeof(v -> 'started') <> 'boolean' or jsonb_typeof(v -> 'finished') <> 'boolean' then return false; end if;
  if not (v ->> 'currentChapterId') = any(public.udpt_chapters()) then return false; end if;
  if not public.udpt_jnull(v -> 'currentActivityId') and not (v ->> 'currentActivityId') = any(public.udpt_activities()) then return false; end if;
  foreach k in array public.udpt_chapters() loop
    if not coalesce(v -> 'chapters' -> k ->> 'status' in ('LOCKED','AVAILABLE','IN_PROGRESS','COMPLETED','SKIPPED'), false) then return false; end if;
  end loop;
  foreach k in array public.udpt_activities() loop
    if not coalesce(v -> 'activities' -> k ->> 'status' in ('LOCKED','AVAILABLE','REVEALED','CONFIRMED','IN_PROGRESS','COMPLETED','SKIPPED'), false) then return false; end if;
  end loop;
  foreach k in array public.udpt_gifts() loop
    if not coalesce(v -> 'gifts' -> k ->> 'status' in ('LOCKED','UNLOCKED','RECEIVED'), false) then return false; end if;
  end loop;
  if jsonb_typeof(v -> 'home' -> 'order') <> 'array'
     or jsonb_typeof(v -> 'outdoor' -> 'deck') <> 'array'
     or jsonb_typeof(v -> 'outdoor' -> 'revealed') <> 'array'
     or jsonb_typeof(v -> 'outdoor' -> 'confirmed') <> 'boolean'
     or jsonb_typeof(v -> 'lunch' -> 'history') <> 'array'
     or jsonb_typeof(v -> 'lunch' -> 'confirmed') <> 'boolean'
     or jsonb_typeof(v -> 'receivedGiftOrder') <> 'array'
     or jsonb_typeof(v -> 'disabledActivities') <> 'array'
     or jsonb_typeof(v -> 'disabledFoodOptions') <> 'array'
     or jsonb_typeof(v -> 'settings') <> 'object'
     or jsonb_typeof(v -> 'settings' -> 'activityDetails') <> 'object'
     or not public.udpt_is_int(v -> 'memoryEpoch', 0, 1000000)
     or not public.udpt_is_int(v -> 'outdoor' -> 'wildcards' -> 'granted', 0, 99)
     or not public.udpt_is_int(v -> 'outdoor' -> 'wildcards' -> 'used', 0, 99)
     or not public.udpt_is_int(v -> 'lunch' -> 'wildcards' -> 'granted', 0, 99)
     or not public.udpt_is_int(v -> 'lunch' -> 'wildcards' -> 'used', 0, 99) then
    return false;
  end if;
  if (v -> 'outdoor' -> 'wildcards' ->> 'used')::int > (v -> 'outdoor' -> 'wildcards' ->> 'granted')::int
     or (v -> 'lunch' -> 'wildcards' ->> 'used')::int > (v -> 'lunch' -> 'wildcards' ->> 'granted')::int then
    return false;
  end if;
  if octet_length(v::text) > 30000 then return false; end if;
  return true;
end
$$;

-- ─────────────────────────── Transiciones auxiliares ───────────────────────────
create or replace function public.udpt_make_available(s jsonb, p_chapter text) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare a text;
begin
  if s -> 'chapters' -> p_chapter ->> 'status' = 'LOCKED' then
    s := jsonb_set(s, array['chapters', p_chapter, 'status'], '"AVAILABLE"');
  end if;
  foreach a in array public.udpt_chapter_activities(p_chapter) loop
    if s -> 'activities' -> a ->> 'status' = 'LOCKED' then
      s := jsonb_set(s, array['activities', a, 'status'], '"AVAILABLE"');
    end if;
  end loop;
  -- El mazo se baraja UNA sola vez (ORDER BY random() ≡ Fisher-Yates) y queda persistido.
  if p_chapter = 'outdoor' and jsonb_array_length(s -> 'outdoor' -> 'deck') = 0 then
    s := jsonb_set(s, '{outdoor,deck}', (select jsonb_agg(x order by random()) from unnest(public.udpt_outdoor_options()) x));
  end if;
  return s;
end
$$;

create or replace function public.udpt_recompute_current(s jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare v text;
begin
  if not public.udpt_is_done(s -> 'chapters' -> (s ->> 'currentChapterId') ->> 'status') then return s; end if;
  select c into v from unnest(public.udpt_chapters()) with ordinality t(c, i)
   where not public.udpt_is_done(s -> 'chapters' -> c ->> 'status') order by i limit 1;
  return jsonb_set(s, '{currentChapterId}', to_jsonb(coalesce(v, 'final')));
end
$$;

create or replace function public.udpt_complete_chapter(s jsonb, p_chapter text, p_status text, ts jsonb) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare v_next text;
begin
  s := jsonb_set(s, array['chapters', p_chapter], jsonb_build_object('status', p_status, 'completedAt', ts));
  v_next := public.udpt_next_chapter(p_chapter);
  if v_next is not null then s := public.udpt_make_available(s, v_next); end if;
  if p_chapter = 'final' and not (s ->> 'finished')::boolean then
    s := jsonb_set(jsonb_set(s, '{finished}', 'true'), '{finishedAt}', ts);
  end if;
  return public.udpt_recompute_current(s);
end
$$;

create or replace function public.udpt_unlock_gift(s jsonb, p_gift text, ts jsonb) returns jsonb
language plpgsql set search_path = '' as $$
begin
  if s -> 'gifts' -> p_gift ->> 'status' = 'LOCKED' then
    s := jsonb_set(s, array['gifts', p_gift], jsonb_build_object('status', 'UNLOCKED', 'unlockedAt', ts, 'receivedAt', null));
  end if;
  return s;
end
$$;

create or replace function public.udpt_mark_chapter_in_progress(s jsonb, p_chapter text) returns jsonb
language plpgsql set search_path = '' as $$
begin
  if s -> 'chapters' -> p_chapter ->> 'status' = 'AVAILABLE' then
    s := jsonb_set(s, array['chapters', p_chapter, 'status'], '"IN_PROGRESS"');
  end if;
  return s;
end
$$;

create or replace function public.udpt_start_activity(s jsonb, p_activity text, ts jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare v_chapter text := public.udpt_chapter_of(p_activity);
begin
  s := jsonb_set(s, array['activities', p_activity, 'status'], '"IN_PROGRESS"');
  if public.udpt_jnull(s -> 'activities' -> p_activity -> 'startedAt') then
    s := jsonb_set(s, array['activities', p_activity, 'startedAt'], ts);
  end if;
  s := jsonb_set(s, '{currentActivityId}', to_jsonb(p_activity));
  s := public.udpt_mark_chapter_in_progress(s, v_chapter);
  return jsonb_set(s, '{currentChapterId}', to_jsonb(v_chapter));
end
$$;

create or replace function public.udpt_finalize_activity(s jsonb, p_activity text, p_status text, ts jsonb) returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  v_chapter text := public.udpt_chapter_of(p_activity);
  v_acts text[] := public.udpt_chapter_activities(v_chapter);
  v_all_done boolean;
  v_all_skipped boolean;
begin
  s := jsonb_set(s, array['activities', p_activity, 'status'], to_jsonb(p_status));
  s := jsonb_set(s, array['activities', p_activity, 'completedAt'], ts);
  if s ->> 'currentActivityId' = p_activity then s := jsonb_set(s, '{currentActivityId}', 'null'); end if;

  if v_chapter = 'home' and p_status = 'COMPLETED' then
    if not (s -> 'home' -> 'order' ? p_activity) then
      s := jsonb_set(s, '{home,order}', (s -> 'home' -> 'order') || to_jsonb(p_activity));
    end if;
    s := public.udpt_unlock_gift(s, public.udpt_home_gift(p_activity), ts);
  end if;

  select bool_and(public.udpt_is_done(s -> 'activities' -> x ->> 'status')),
         bool_and(s -> 'activities' -> x ->> 'status' = 'SKIPPED')
    into v_all_done, v_all_skipped
    from unnest(v_acts) x;
  if v_all_done and not public.udpt_is_done(s -> 'chapters' -> v_chapter ->> 'status') then
    s := public.udpt_complete_chapter(s, v_chapter, case when v_all_skipped then 'SKIPPED' else 'COMPLETED' end, ts);
  end if;
  return s;
end
$$;

create or replace function public.udpt_require_started(s jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  if not (s ->> 'started')::boolean then perform public.udpt_raise('NOT_STARTED', 'La aventura todavía no comienza.'); end if;
end
$$;

create or replace function public.udpt_require_accessible(s jsonb, p_chapter text) returns void
language plpgsql set search_path = '' as $$
declare v text := s -> 'chapters' -> p_chapter ->> 'status';
begin
  if public.udpt_is_done(v) then perform public.udpt_raise('ALREADY_DONE', 'Este capítulo ya terminó.'); end if;
  if v is null or v not in ('AVAILABLE','IN_PROGRESS') then perform public.udpt_raise('CHAPTER_LOCKED', 'Este capítulo todavía está bloqueado.'); end if;
end
$$;

create or replace function public.udpt_require_no_current(s jsonb, p_except text default null) returns void
language plpgsql set search_path = '' as $$
begin
  if not public.udpt_jnull(s -> 'currentActivityId') and (s ->> 'currentActivityId') is distinct from p_except then
    perform public.udpt_raise('ACTIVITY_IN_PROGRESS', 'Primero terminemos la actividad en curso.');
  end if;
end
$$;

-- ─────────────────────────── Transición principal ───────────────────────────
create or replace function public.udpt_transition(p_state jsonb, p_type text, p_payload jsonb, p_now timestamptz)
returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  s jsonb := p_state;
  p jsonb := coalesce(p_payload, '{}'::jsonb);
  ts jsonb := to_jsonb(p_now);
  v_id text;
  v_status text;
  v_idx integer;
  v_slot text;
  v_current text;
  v_cur_disabled boolean;
  v_enabled_revealed integer;
  v_g integer;
  v_u integer;
  v_d jsonb;
  v_maps text;
  v_venue text;
  v_address text;
  v_notes text;
  v_fresh jsonb;
  v_act text;
  v_is_outdoor boolean;
  v_choice text;
  v_restored jsonb;
begin
  case p_type

  when 'START_ADVENTURE' then
    if (s ->> 'started')::boolean then perform public.udpt_raise('ALREADY_DONE', 'La aventura ya había comenzado.'); end if;
    s := jsonb_set(s, '{started}', 'true');
    s := jsonb_set(s, '{startedAt}', ts);
    s := jsonb_set(s, '{gifts,flowers}', jsonb_build_object('status', 'RECEIVED', 'unlockedAt', ts, 'receivedAt', ts));
    if not (s -> 'receivedGiftOrder' ? 'flowers') then
      s := jsonb_set(s, '{receivedGiftOrder}', (s -> 'receivedGiftOrder') || '"flowers"'::jsonb);
    end if;
    s := public.udpt_complete_chapter(s, 'welcome', 'COMPLETED', ts);

  when 'REVEAL_FIXED_ACTIVITY' then
    perform public.udpt_require_started(s);
    v_id := p ->> 'activityId';
    if jsonb_typeof(p -> 'activityId') is distinct from 'string' or v_id not in ('breakfast','dessert','final') then
      perform public.udpt_raise('INVALID_ACTION', 'Actividad desconocida.');
    end if;
    perform public.udpt_require_accessible(s, public.udpt_chapter_of(v_id));
    v_status := s -> 'activities' -> v_id ->> 'status';
    if v_status = 'IN_PROGRESS' or public.udpt_is_done(v_status) then perform public.udpt_raise('ALREADY_DONE', 'Esta sorpresa ya se reveló.'); end if;
    perform public.udpt_require_no_current(s);
    s := public.udpt_start_activity(s, v_id, ts);
    if v_id = 'final' then s := public.udpt_unlock_gift(s, 'final-gift', ts); end if;

  when 'SELECT_HOME_ACTIVITY' then
    perform public.udpt_require_started(s);
    v_id := p ->> 'activityId';
    if jsonb_typeof(p -> 'activityId') is distinct from 'string' or not v_id = any(public.udpt_home_activities()) then
      perform public.udpt_raise('INVALID_ACTION', 'Actividad desconocida.');
    end if;
    perform public.udpt_require_accessible(s, 'home');
    v_status := s -> 'activities' -> v_id ->> 'status';
    if v_status = 'IN_PROGRESS' or public.udpt_is_done(v_status) then perform public.udpt_raise('ALREADY_DONE', 'Esta aventura ya se eligió.'); end if;
    perform public.udpt_require_no_current(s);
    s := public.udpt_start_activity(s, v_id, ts);

  when 'COMPLETE_ACTIVITY' then
    perform public.udpt_require_started(s);
    v_id := p ->> 'activityId';
    if jsonb_typeof(p -> 'activityId') is distinct from 'string' or not v_id = any(public.udpt_activities()) then
      perform public.udpt_raise('INVALID_ACTION', 'Actividad desconocida.');
    end if;
    v_status := s -> 'activities' -> v_id ->> 'status';
    if public.udpt_is_done(v_status) then perform public.udpt_raise('ALREADY_DONE', 'Esta actividad ya terminó.'); end if;
    if v_status <> 'IN_PROGRESS' then perform public.udpt_raise('INVALID_TRANSITION', 'Esta actividad no está en curso.'); end if;
    if v_id = 'final' and s -> 'gifts' -> 'final-gift' ->> 'status' <> 'RECEIVED' then
      perform public.udpt_raise('GIFT_NOT_RECEIVED', 'Primero recibe tu última sorpresa.');
    end if;
    s := public.udpt_finalize_activity(s, v_id, 'COMPLETED', ts);

  when 'REVEAL_RANDOM_CARD' then
    perform public.udpt_require_started(s);
    perform public.udpt_require_accessible(s, 'outdoor');
    if (s -> 'outdoor' ->> 'confirmed')::boolean then perform public.udpt_raise('ALREADY_DONE', 'La aventura exterior ya está decidida.'); end if;
    if jsonb_array_length(s -> 'outdoor' -> 'deck') = 0 then s := public.udpt_make_available(s, 'outdoor'); end if;
    if not public.udpt_is_int(p -> 'index', 0, jsonb_array_length(s -> 'outdoor' -> 'deck') - 1) then
      perform public.udpt_raise('INVALID_ACTION', 'Carta inválida.');
    end if;
    v_idx := (p ->> 'index')::integer;
    v_id := s -> 'outdoor' -> 'deck' ->> v_idx;
    if s -> 'disabledActivities' ? v_id then perform public.udpt_raise('OPTION_DISABLED', 'Esta aventura no está disponible.'); end if;
    if not (s -> 'outdoor' -> 'revealed' ? v_id) then
      select count(*) into v_enabled_revealed
        from jsonb_array_elements_text(s -> 'outdoor' -> 'revealed') r
       where not (s -> 'disabledActivities' ? r);
      if v_enabled_revealed > 0 then
        v_g := (s -> 'outdoor' -> 'wildcards' ->> 'granted')::int;
        v_u := (s -> 'outdoor' -> 'wildcards' ->> 'used')::int;
        if v_g - v_u <= 0 then perform public.udpt_raise('NO_WILDCARDS', 'Ya no quedan comodines.'); end if;
        s := jsonb_set(s, '{outdoor,wildcards,used}', to_jsonb(v_u + 1));
      end if;
      s := jsonb_set(s, '{outdoor,revealed}', (s -> 'outdoor' -> 'revealed') || to_jsonb(v_id));
    end if;
    s := jsonb_set(s, '{outdoor,selected}', to_jsonb(v_id));
    if s -> 'activities' -> 'outdoor' ->> 'status' = 'AVAILABLE' then
      s := jsonb_set(s, '{activities,outdoor,status}', '"REVEALED"');
    end if;
    s := public.udpt_mark_chapter_in_progress(s, 'outdoor');

  when 'SELECT_REVEALED_OPTION', 'CONFIRM_OUTDOOR_SELECTION' then
    perform public.udpt_require_started(s);
    v_id := p ->> 'optionId';
    if jsonb_typeof(p -> 'optionId') is distinct from 'string' or not v_id = any(public.udpt_outdoor_options()) then
      perform public.udpt_raise('INVALID_ACTION', 'Opción desconocida.');
    end if;
    perform public.udpt_require_accessible(s, 'outdoor');
    if (s -> 'outdoor' ->> 'confirmed')::boolean then perform public.udpt_raise('ALREADY_DONE', 'La aventura exterior ya está decidida.'); end if;
    if not (s -> 'outdoor' -> 'revealed' ? v_id) then perform public.udpt_raise('INVALID_TRANSITION', 'Esa carta todavía no se descubre.'); end if;
    if s -> 'disabledActivities' ? v_id then perform public.udpt_raise('OPTION_DISABLED', 'Esta aventura no está disponible.'); end if;
    s := jsonb_set(s, '{outdoor,selected}', to_jsonb(v_id));
    if p_type = 'CONFIRM_OUTDOOR_SELECTION' then
      perform public.udpt_require_no_current(s);
      s := jsonb_set(s, '{outdoor,confirmed}', 'true');
      s := public.udpt_start_activity(s, 'outdoor', ts);
    end if;

  when 'SELECT_FOOD', 'CHANGE_FOOD_SELECTION', 'CONFIRM_FOOD_SELECTION' then
    perform public.udpt_require_started(s);
    v_id := p ->> 'optionId';
    if jsonb_typeof(p -> 'optionId') is distinct from 'string' or not v_id = any(public.udpt_food_options()) then
      perform public.udpt_raise('INVALID_ACTION', 'Opción desconocida.');
    end if;
    perform public.udpt_require_accessible(s, 'lunch');
    if (s -> 'lunch' ->> 'confirmed')::boolean then perform public.udpt_raise('ALREADY_DONE', 'La comida ya está decidida.'); end if;
    if s -> 'disabledFoodOptions' ? v_id then perform public.udpt_raise('OPTION_DISABLED', 'Esa opción no está disponible.'); end if;
    v_current := s -> 'lunch' ->> 'selected';
    v_cur_disabled := v_current is not null and (s -> 'disabledFoodOptions' ? v_current);

    if p_type = 'CONFIRM_FOOD_SELECTION' then
      if v_current is distinct from v_id then perform public.udpt_raise('INVALID_TRANSITION', 'La elección cambió; revísala de nuevo.'); end if;
      perform public.udpt_require_no_current(s);
      s := jsonb_set(s, '{lunch,confirmed}', 'true');
      s := public.udpt_start_activity(s, 'lunch', ts);
    else
      if v_current = v_id then perform public.udpt_raise('ALREADY_DONE', 'Esa ya es tu elección.'); end if;
      if p_type = 'SELECT_FOOD' then
        if v_current is not null and not v_cur_disabled then
          perform public.udpt_raise('INVALID_TRANSITION', 'Para cambiar de opción usa tu comodín.');
        end if;
      else
        if v_current is null then perform public.udpt_raise('INVALID_TRANSITION', 'Primero elige una opción.'); end if;
        if not v_cur_disabled then
          v_g := (s -> 'lunch' -> 'wildcards' ->> 'granted')::int;
          v_u := (s -> 'lunch' -> 'wildcards' ->> 'used')::int;
          if v_g - v_u <= 0 then perform public.udpt_raise('NO_WILDCARDS', 'Ya no quedan comodines.'); end if;
          s := jsonb_set(s, '{lunch,wildcards,used}', to_jsonb(v_u + 1));
        end if;
      end if;
      s := jsonb_set(s, '{lunch,selected}', to_jsonb(v_id));
      s := jsonb_set(s, '{lunch,history}', (s -> 'lunch' -> 'history') || to_jsonb(v_id));
      if s -> 'activities' -> 'lunch' ->> 'status' = 'AVAILABLE' then
        s := jsonb_set(s, '{activities,lunch,status}', '"REVEALED"');
      end if;
      s := public.udpt_mark_chapter_in_progress(s, 'lunch');
    end if;

  when 'RECEIVE_GIFT' then
    v_id := p ->> 'giftId';
    if jsonb_typeof(p -> 'giftId') is distinct from 'string' or not v_id = any(public.udpt_gifts()) then
      perform public.udpt_raise('INVALID_ACTION', 'Regalo desconocido.');
    end if;
    v_status := s -> 'gifts' -> v_id ->> 'status';
    if v_status = 'RECEIVED' then perform public.udpt_raise('ALREADY_DONE', 'Este regalo ya se recibió.'); end if;
    if v_status = 'LOCKED' then perform public.udpt_raise('GIFT_LOCKED', 'Este regalo todavía está bloqueado.'); end if;
    s := jsonb_set(s, array['gifts', v_id], jsonb_build_object(
      'status', 'RECEIVED',
      'unlockedAt', case when public.udpt_jnull(s -> 'gifts' -> v_id -> 'unlockedAt') then ts else s -> 'gifts' -> v_id -> 'unlockedAt' end,
      'receivedAt', ts));
    if not (s -> 'receivedGiftOrder' ? v_id) then
      s := jsonb_set(s, '{receivedGiftOrder}', (s -> 'receivedGiftOrder') || to_jsonb(v_id));
    end if;

  -- ───────────── Administración ─────────────
  when 'ADMIN_SET_OPTION_ENABLED' then
    if jsonb_typeof(p -> 'enabled') is distinct from 'boolean' then perform public.udpt_raise('INVALID_ACTION', 'Valor inválido.'); end if;
    v_id := p ->> 'optionId';
    if p ->> 'kind' = 'outdoor' then
      if jsonb_typeof(p -> 'optionId') is distinct from 'string' or not v_id = any(public.udpt_outdoor_options()) then
        perform public.udpt_raise('INVALID_ACTION', 'Opción desconocida.');
      end if;
      v_slot := 'disabledActivities';
    elsif p ->> 'kind' = 'food' then
      if jsonb_typeof(p -> 'optionId') is distinct from 'string' or not v_id = any(public.udpt_food_options()) then
        perform public.udpt_raise('INVALID_ACTION', 'Opción desconocida.');
      end if;
      v_slot := 'disabledFoodOptions';
    else
      perform public.udpt_raise('INVALID_ACTION', 'Tipo inválido.');
    end if;
    if (p ->> 'enabled')::boolean then
      s := jsonb_set(s, array[v_slot], (s -> v_slot) - v_id);
    elsif not (s -> v_slot ? v_id) then
      s := jsonb_set(s, array[v_slot], (s -> v_slot) || to_jsonb(v_id));
    end if;

  when 'ADMIN_ADJUST_WILDCARDS' then
    if not public.udpt_is_int(p -> 'grantedDelta', -10, 10) or not public.udpt_is_int(p -> 'usedDelta', -10, 10) then
      perform public.udpt_raise('INVALID_ACTION', 'Cantidad inválida.');
    end if;
    v_slot := p ->> 'pool';
    if v_slot is null or v_slot not in ('outdoor', 'lunch') then perform public.udpt_raise('INVALID_ACTION', 'Tipo de comodín inválido.'); end if;
    v_g := (s -> v_slot -> 'wildcards' ->> 'granted')::int + (p ->> 'grantedDelta')::int;
    v_u := (s -> v_slot -> 'wildcards' ->> 'used')::int + (p ->> 'usedDelta')::int;
    if v_g < 0 or v_u < 0 or v_u > v_g or v_g > 20 then
      perform public.udpt_raise('INVALID_ACTION', 'Los comodines no pueden quedar negativos ni superar los otorgados.');
    end if;
    s := jsonb_set(s, array[v_slot, 'wildcards'], jsonb_build_object('granted', v_g, 'used', v_u));

  when 'ADMIN_OVERRIDE_SELECTION' then
    perform public.udpt_require_started(s);
    if jsonb_typeof(p -> 'confirm') is distinct from 'boolean' then perform public.udpt_raise('INVALID_ACTION', 'Valor inválido.'); end if;
    v_is_outdoor := p ->> 'kind' = 'outdoor';
    if not v_is_outdoor and p ->> 'kind' is distinct from 'food' then perform public.udpt_raise('INVALID_ACTION', 'Tipo inválido.'); end if;
    v_slot := case when v_is_outdoor then 'outdoor' else 'lunch' end;
    v_id := p ->> 'optionId';
    if jsonb_typeof(p -> 'optionId') is distinct from 'string'
       or not v_id = any(case when v_is_outdoor then public.udpt_outdoor_options() else public.udpt_food_options() end) then
      perform public.udpt_raise('INVALID_ACTION', 'Opción desconocida.');
    end if;
    if s -> (case when v_is_outdoor then 'disabledActivities' else 'disabledFoodOptions' end) ? v_id then
      perform public.udpt_raise('OPTION_DISABLED', 'Primero habilita esa opción.');
    end if;
    v_status := s -> 'activities' -> v_slot ->> 'status';
    if s -> 'chapters' -> v_slot ->> 'status' = 'LOCKED' then perform public.udpt_raise('CHAPTER_LOCKED', 'Primero desbloquea ese capítulo.'); end if;

    if v_is_outdoor then
      if jsonb_array_length(s -> 'outdoor' -> 'deck') = 0 then s := public.udpt_make_available(s, 'outdoor'); end if;
      if not (s -> 'outdoor' -> 'revealed' ? v_id) then
        s := jsonb_set(s, '{outdoor,revealed}', (s -> 'outdoor' -> 'revealed') || to_jsonb(v_id));
      end if;
    else
      if (s -> 'lunch' ->> 'selected') is distinct from v_id then
        s := jsonb_set(s, '{lunch,history}', (s -> 'lunch' -> 'history') || to_jsonb(v_id));
      end if;
    end if;
    s := jsonb_set(s, array[v_slot, 'selected'], to_jsonb(v_id));

    if public.udpt_is_done(v_status) then
      s := jsonb_set(s, array[v_slot, 'confirmed'], 'true');
    elsif (p ->> 'confirm')::boolean then
      perform public.udpt_require_no_current(s, v_slot);
      s := jsonb_set(s, array[v_slot, 'confirmed'], 'true');
      s := public.udpt_start_activity(s, v_slot, ts);
    else
      s := jsonb_set(s, array[v_slot, 'confirmed'], 'false');
      if s ->> 'currentActivityId' = v_slot then s := jsonb_set(s, '{currentActivityId}', 'null'); end if;
      s := jsonb_set(s, array['activities', v_slot, 'status'], '"REVEALED"');
      s := public.udpt_mark_chapter_in_progress(s, v_slot);
    end if;

  when 'ADMIN_REOPEN_SELECTION' then
    if p ->> 'kind' is null or p ->> 'kind' not in ('outdoor', 'food') then perform public.udpt_raise('INVALID_ACTION', 'Tipo inválido.'); end if;
    v_slot := case when p ->> 'kind' = 'outdoor' then 'outdoor' else 'lunch' end;
    if public.udpt_is_done(s -> 'activities' -> v_slot ->> 'status') then perform public.udpt_raise('ALREADY_DONE', 'Esa actividad ya terminó.'); end if;
    if not (s -> v_slot ->> 'confirmed')::boolean then perform public.udpt_raise('INVALID_TRANSITION', 'La elección no está confirmada.'); end if;
    s := jsonb_set(s, array[v_slot, 'confirmed'], 'false');
    if s ->> 'currentActivityId' = v_slot then s := jsonb_set(s, '{currentActivityId}', 'null'); end if;
    s := jsonb_set(s, array['activities', v_slot, 'status'],
                   case when public.udpt_jnull(s -> v_slot -> 'selected') then '"AVAILABLE"'::jsonb else '"REVEALED"'::jsonb end);

  when 'ADMIN_COMPLETE_ACTIVITY', 'ADMIN_SKIP_ACTIVITY' then
    perform public.udpt_require_started(s);
    v_id := p ->> 'activityId';
    if jsonb_typeof(p -> 'activityId') is distinct from 'string' or not v_id = any(public.udpt_activities()) then
      perform public.udpt_raise('INVALID_ACTION', 'Actividad desconocida.');
    end if;
    if public.udpt_is_done(s -> 'activities' -> v_id ->> 'status') then perform public.udpt_raise('ALREADY_DONE', 'Esta actividad ya terminó.'); end if;
    s := public.udpt_finalize_activity(s, v_id, case when p_type = 'ADMIN_COMPLETE_ACTIVITY' then 'COMPLETED' else 'SKIPPED' end, ts);

  when 'ADMIN_SET_CURRENT_CHAPTER' then
    perform public.udpt_require_started(s);
    v_id := p ->> 'chapterId';
    if jsonb_typeof(p -> 'chapterId') is distinct from 'string' or not v_id = any(public.udpt_chapters()) then
      perform public.udpt_raise('INVALID_ACTION', 'Capítulo desconocido.');
    end if;
    if public.udpt_is_done(s -> 'chapters' -> v_id ->> 'status') then perform public.udpt_raise('ALREADY_DONE', 'Ese capítulo ya terminó.'); end if;
    s := public.udpt_make_available(s, v_id);
    s := jsonb_set(s, '{currentChapterId}', to_jsonb(v_id));

  when 'ADMIN_SKIP_CHAPTER' then
    perform public.udpt_require_started(s);
    v_id := p ->> 'chapterId';
    if jsonb_typeof(p -> 'chapterId') is distinct from 'string' or not v_id = any(public.udpt_chapters()) or v_id = 'welcome' then
      perform public.udpt_raise('INVALID_ACTION', 'Capítulo inválido.');
    end if;
    if public.udpt_is_done(s -> 'chapters' -> v_id ->> 'status') then perform public.udpt_raise('ALREADY_DONE', 'Ese capítulo ya terminó.'); end if;
    foreach v_act in array public.udpt_chapter_activities(v_id) loop
      if not public.udpt_is_done(s -> 'activities' -> v_act ->> 'status') then
        s := jsonb_set(s, array['activities', v_act, 'status'], '"SKIPPED"');
        s := jsonb_set(s, array['activities', v_act, 'completedAt'], ts);
        if s ->> 'currentActivityId' = v_act then s := jsonb_set(s, '{currentActivityId}', 'null'); end if;
      end if;
    end loop;
    s := public.udpt_complete_chapter(s, v_id, 'SKIPPED', ts);

  when 'ADMIN_OVERRIDE_GIFT' then
    v_id := p ->> 'giftId';
    if jsonb_typeof(p -> 'giftId') is distinct from 'string' or not v_id = any(public.udpt_gifts()) then
      perform public.udpt_raise('INVALID_ACTION', 'Regalo desconocido.');
    end if;
    v_status := p ->> 'status';
    if v_status is null or v_status not in ('LOCKED', 'UNLOCKED', 'RECEIVED') then perform public.udpt_raise('INVALID_ACTION', 'Estado inválido.'); end if;
    if v_status = 'LOCKED' then
      s := jsonb_set(s, array['gifts', v_id], jsonb_build_object('status', 'LOCKED', 'unlockedAt', null, 'receivedAt', null));
    elsif v_status = 'UNLOCKED' then
      s := jsonb_set(s, array['gifts', v_id], jsonb_build_object('status', 'UNLOCKED',
        'unlockedAt', case when public.udpt_jnull(s -> 'gifts' -> v_id -> 'unlockedAt') then ts else s -> 'gifts' -> v_id -> 'unlockedAt' end,
        'receivedAt', null));
    else
      s := jsonb_set(s, array['gifts', v_id], jsonb_build_object('status', 'RECEIVED',
        'unlockedAt', case when public.udpt_jnull(s -> 'gifts' -> v_id -> 'unlockedAt') then ts else s -> 'gifts' -> v_id -> 'unlockedAt' end,
        'receivedAt', case when public.udpt_jnull(s -> 'gifts' -> v_id -> 'receivedAt') then ts else s -> 'gifts' -> v_id -> 'receivedAt' end));
    end if;
    s := jsonb_set(s, '{receivedGiftOrder}', (s -> 'receivedGiftOrder') - v_id);
    if v_status = 'RECEIVED' then
      s := jsonb_set(s, '{receivedGiftOrder}', (s -> 'receivedGiftOrder') || to_jsonb(v_id));
    end if;

  when 'ADMIN_UPDATE_SETTINGS' then
    if jsonb_typeof(p -> 'showHintsBeforeReveal') is distinct from 'boolean' then perform public.udpt_raise('INVALID_ACTION', 'Valor inválido.'); end if;
    s := jsonb_set(s, '{settings,showHintsBeforeReveal}', p -> 'showHintsBeforeReveal');

  when 'ADMIN_UPDATE_ACTIVITY_DETAILS' then
    v_id := p ->> 'optionId';
    if jsonb_typeof(p -> 'optionId') is distinct from 'string'
       or not v_id = any(public.udpt_outdoor_options() || public.udpt_food_options()) then
      perform public.udpt_raise('INVALID_ACTION', 'Opción desconocida.');
    end if;
    v_d := case when public.udpt_jnull(p -> 'details') then '{}'::jsonb else p -> 'details' end;
    if jsonb_typeof(v_d) <> 'object' then perform public.udpt_raise('INVALID_ACTION', 'Datos inválidos.'); end if;
    v_maps := public.udpt_clean_text(v_d -> 'mapsUrl', 500);
    if v_maps <> '' and v_maps !~ '^https://' then perform public.udpt_raise('INVALID_ACTION', 'El enlace debe comenzar con https://'); end if;
    v_venue := public.udpt_clean_text(v_d -> 'venue', 300);
    v_address := public.udpt_clean_text(v_d -> 'address', 300);
    v_notes := public.udpt_clean_text(v_d -> 'notes', 1000);
    s := jsonb_set(s, array['settings', 'activityDetails', v_id],
                   jsonb_build_object('venue', v_venue, 'address', v_address, 'mapsUrl', v_maps, 'notes', v_notes));

  when 'ADMIN_RESET_PROGRESS' then
    v_fresh := public.udpt_initial_state();
    v_fresh := jsonb_set(v_fresh, '{memoryEpoch}', s -> 'memoryEpoch');
    s := jsonb_set(v_fresh, '{settings}', s -> 'settings');

  when 'ADMIN_RESTORE_STATE' then
    v_restored := p -> 'state';
    if not public.udpt_validate_state(v_restored) then perform public.udpt_raise('INVALID_STATE', 'El respaldo no tiene un formato válido.'); end if;
    s := jsonb_set(v_restored, '{memoryEpoch}', s -> 'memoryEpoch');

  else
    perform public.udpt_raise('INVALID_ACTION', 'Acción desconocida.');
  end case;

  return s;
end
$$;

-- ─────────────────────────── RPC: apply_action ───────────────────────────
-- Operación atómica: bloqueo de fila → idempotencia → versión → transición
-- → incremento de versión → evento. Devuelve siempre el estado vigente.
create or replace function public.apply_action(
  p_adventure_id uuid,
  p_action_id uuid,
  p_type text,
  p_payload jsonb default '{}'::jsonb,
  p_expected_version integer default null,
  p_source text default 'participant'
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.adventure_state%rowtype;
  v_new jsonb;
  v_code text;
  v_detail text;
  v_version integer;
  v_now timestamptz := now();
  v_result jsonb := '{}'::jsonb;
  v_payload jsonb := coalesce(p_payload, '{}'::jsonb);
begin
  if p_adventure_id is null or p_action_id is null or p_type is null or char_length(p_type) > 60 then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Parámetros incompletos.');
  end if;
  if p_source is null or p_source not in ('participant', 'admin') then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Origen inválido.');
  end if;
  if jsonb_typeof(v_payload) <> 'object' or octet_length(v_payload::text) > 32768 then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Payload inválido.');
  end if;

  select * into v_row from public.adventure_state where adventure_id = p_adventure_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND', 'message', 'La aventura no existe.');
  end if;

  -- Idempotencia: un reintento con el mismo action_id devuelve el estado actual.
  if exists (select 1 from public.adventure_events e where e.action_id = p_action_id) then
    return jsonb_build_object('ok', true, 'duplicate', true, 'state', v_row.state, 'version', v_row.version, 'updatedAt', v_row.updated_at);
  end if;

  if p_expected_version is not null and p_expected_version <> v_row.version then
    return jsonb_build_object('ok', false, 'error', 'VERSION_CONFLICT', 'message', 'El estado cambió.',
                              'state', v_row.state, 'version', v_row.version, 'updatedAt', v_row.updated_at);
  end if;

  begin
    v_new := public.udpt_transition(v_row.state, p_type, v_payload, v_now);
  exception when sqlstate 'P0001' then
    get stacked diagnostics v_code = message_text, v_detail = pg_exception_detail;
    return jsonb_build_object('ok', false, 'error', v_code, 'message', v_detail,
                              'state', v_row.state, 'version', v_row.version, 'updatedAt', v_row.updated_at);
  end;

  v_version := v_row.version + 1;
  update public.adventure_state set state = v_new, version = v_version, updated_at = v_now where adventure_id = p_adventure_id;

  v_result := case p_type
    when 'REVEAL_RANDOM_CARD' then jsonb_build_object('optionId', v_new -> 'outdoor' -> 'selected',
      'wildcardUsed', (v_new -> 'outdoor' -> 'wildcards' ->> 'used')::int - (v_row.state -> 'outdoor' -> 'wildcards' ->> 'used')::int)
    when 'CHANGE_FOOD_SELECTION' then jsonb_build_object('from', v_row.state -> 'lunch' -> 'selected',
      'wildcardUsed', (v_new -> 'lunch' -> 'wildcards' ->> 'used')::int - (v_row.state -> 'lunch' -> 'wildcards' ->> 'used')::int)
    else '{}'::jsonb
  end;

  insert into public.adventure_events (adventure_id, action_id, event_type, payload, source, state_version, created_at)
  values (p_adventure_id, p_action_id, p_type,
          case when p_type = 'ADMIN_RESTORE_STATE' then jsonb_build_object('restored', true)
               else v_payload || jsonb_build_object('_result', v_result) end,
          p_source, v_version, v_now);

  return jsonb_build_object('ok', true, 'duplicate', false, 'state', v_new, 'version', v_version, 'updatedAt', v_now);
end
$$;

-- ─────────────────────────── RPC: fotografías ───────────────────────────
create or replace function public.register_memory(
  p_adventure_id uuid,
  p_memory jsonb,
  p_memory_epoch integer,
  p_source text default 'participant'
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_state jsonb;
  v_id uuid;
  v_chapter text := p_memory ->> 'chapterId';
  v_activity text := nullif(p_memory ->> 'activityId', '');
  v_folder text;
  v_path text := p_memory ->> 'storagePath';
  v_thumb text := nullif(p_memory ->> 'thumbnailPath', '');
  v_row public.memories%rowtype;
  v_captured timestamptz;
begin
  if p_adventure_id is null or p_memory is null or jsonb_typeof(p_memory) <> 'object' then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Datos incompletos.');
  end if;
  if p_source is null or p_source not in ('participant', 'admin') then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Origen inválido.');
  end if;
  begin
    v_id := (p_memory ->> 'id')::uuid;
    v_captured := nullif(p_memory ->> 'capturedAt', '')::timestamptz;
  exception when others then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Identificador o fecha inválidos.');
  end;
  if v_id is null then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Falta el identificador.');
  end if;

  -- FOR SHARE: espera si hay un reinicio completo en curso.
  select state into v_state from public.adventure_state where adventure_id = p_adventure_id for share;
  if not found then return jsonb_build_object('ok', false, 'error', 'NOT_FOUND', 'message', 'La aventura no existe.'); end if;

  -- Idempotente: si ya existe, se devuelve tal cual.
  select * into v_row from public.memories where id = v_id;
  if found then
    if v_row.adventure_id <> p_adventure_id then
      return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Identificador en uso.');
    end if;
    return jsonb_build_object('ok', true, 'duplicate', true, 'memory', to_jsonb(v_row));
  end if;

  if p_memory_epoch is distinct from (v_state ->> 'memoryEpoch')::int then
    return jsonb_build_object('ok', false, 'error', 'STALE_EPOCH', 'message', 'El álbum se reinició después de tomar esta foto.');
  end if;

  if v_chapter is null or not v_chapter = any(public.udpt_chapters() || array['general']) then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Capítulo inválido.');
  end if;
  if v_activity is not null and not v_activity = any(public.udpt_activities()) then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Actividad inválida.');
  end if;
  v_folder := public.udpt_memory_folder(v_chapter, v_activity);
  if v_path is distinct from format('%s/%s/%s.jpg', p_adventure_id, v_folder, v_id) then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Ruta de archivo inválida.');
  end if;
  if v_thumb is not null and v_thumb <> format('%s/%s/%s-thumb.jpg', p_adventure_id, v_folder, v_id) then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Ruta de miniatura inválida.');
  end if;

  -- El archivo debe existir en Storage antes de registrar sus metadatos.
  if not exists (select 1 from storage.objects o where o.bucket_id = 'birthday-memories' and o.name = v_path) then
    return jsonb_build_object('ok', false, 'error', 'FILE_MISSING', 'message', 'El archivo no está en Storage.');
  end if;
  if v_thumb is not null and not exists (select 1 from storage.objects o where o.bucket_id = 'birthday-memories' and o.name = v_thumb) then
    v_thumb := null;
  end if;

  begin
    insert into public.memories (id, adventure_id, chapter_id, activity_id, storage_path, thumbnail_path, original_filename,
                                 mime_type, file_size, width, height, description, uploaded_from, captured_at)
    values (v_id, p_adventure_id, v_chapter, v_activity, v_path, v_thumb,
            left(nullif(p_memory ->> 'originalFilename', ''), 255),
            coalesce(p_memory ->> 'mimeType', 'image/jpeg'),
            (p_memory ->> 'fileSize')::integer,
            nullif(p_memory ->> 'width', '')::integer,
            nullif(p_memory ->> 'height', '')::integer,
            nullif(left(p_memory ->> 'description', 500), ''),
            p_source, v_captured)
    on conflict (id) do nothing
    returning * into v_row;
  exception when check_violation or invalid_text_representation or numeric_value_out_of_range then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Metadatos inválidos.');
  end;
  if v_row.id is null then
    select * into v_row from public.memories where id = v_id;
  end if;

  insert into public.adventure_events (adventure_id, action_id, event_type, payload, source)
  values (p_adventure_id, v_id, 'MEMORY_ADDED', jsonb_build_object('memoryId', v_id, 'chapterId', v_chapter, 'activityId', v_activity), p_source)
  on conflict (action_id) do nothing;

  return jsonb_build_object('ok', true, 'duplicate', false, 'memory', to_jsonb(v_row));
end
$$;

create or replace function public.update_memory_description(
  p_adventure_id uuid, p_memory_id uuid, p_description text, p_source text default 'participant'
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_row public.memories%rowtype;
begin
  if p_source is null or p_source not in ('participant', 'admin') then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Origen inválido.');
  end if;
  if p_description is not null and char_length(p_description) > 500 then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'La descripción supera 500 caracteres.');
  end if;
  update public.memories set description = nullif(btrim(p_description), '')
   where id = p_memory_id and adventure_id = p_adventure_id
  returning * into v_row;
  if not found then return jsonb_build_object('ok', false, 'error', 'NOT_FOUND', 'message', 'La foto no existe.'); end if;
  insert into public.adventure_events (adventure_id, action_id, event_type, payload, source)
  values (p_adventure_id, gen_random_uuid(), 'MEMORY_UPDATED', jsonb_build_object('memoryId', p_memory_id), p_source);
  return jsonb_build_object('ok', true, 'memory', to_jsonb(v_row));
end
$$;

-- Devuelve las rutas para que el cliente borre los archivos con la API de Storage
-- (Supabase no permite borrar storage.objects directamente desde SQL).
create or replace function public.delete_memory(
  p_adventure_id uuid, p_memory_id uuid, p_source text default 'admin'
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_row public.memories%rowtype;
begin
  if p_source is null or p_source not in ('participant', 'admin') then
    return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Origen inválido.');
  end if;
  delete from public.memories where id = p_memory_id and adventure_id = p_adventure_id returning * into v_row;
  if not found then return jsonb_build_object('ok', true, 'paths', '[]'::jsonb); end if;
  insert into public.adventure_events (adventure_id, action_id, event_type, payload, source)
  values (p_adventure_id, gen_random_uuid(), 'MEMORY_DELETED', jsonb_build_object('memoryId', p_memory_id), p_source);
  return jsonb_build_object('ok', true, 'paths',
    case when v_row.thumbnail_path is null then jsonb_build_array(v_row.storage_path)
         else jsonb_build_array(v_row.storage_path, v_row.thumbnail_path) end);
end
$$;

-- Reinicio completo: progreso + metadatos de fotos. Incrementa memoryEpoch para
-- invalidar subidas pendientes antiguas. Requiere la frase 'BORRAR TODO'.
create or replace function public.reset_adventure_full(
  p_adventure_id uuid, p_action_id uuid, p_confirmation text, p_expected_version integer default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.adventure_state%rowtype;
  v_paths jsonb;
  v_new jsonb;
  v_version integer;
  v_now timestamptz := now();
  v_count integer;
begin
  if p_confirmation is distinct from 'BORRAR TODO' then
    return jsonb_build_object('ok', false, 'error', 'CONFIRMATION_REQUIRED', 'message', 'Escribe BORRAR TODO para confirmar.');
  end if;
  if p_action_id is null then return jsonb_build_object('ok', false, 'error', 'INVALID_ACTION', 'message', 'Falta action_id.'); end if;
  select * into v_row from public.adventure_state where adventure_id = p_adventure_id for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'NOT_FOUND', 'message', 'La aventura no existe.'); end if;
  if exists (select 1 from public.adventure_events e where e.action_id = p_action_id) then
    return jsonb_build_object('ok', true, 'duplicate', true, 'state', v_row.state, 'version', v_row.version, 'paths', '[]'::jsonb);
  end if;
  if p_expected_version is not null and p_expected_version <> v_row.version then
    return jsonb_build_object('ok', false, 'error', 'VERSION_CONFLICT', 'message', 'El estado cambió.', 'state', v_row.state, 'version', v_row.version);
  end if;

  select coalesce(jsonb_agg(x), '[]'::jsonb) into v_paths from (
    select storage_path as x from public.memories where adventure_id = p_adventure_id
    union all
    select thumbnail_path from public.memories where adventure_id = p_adventure_id and thumbnail_path is not null
  ) t;
  delete from public.memories where adventure_id = p_adventure_id;
  get diagnostics v_count = row_count;

  v_new := public.udpt_initial_state();
  v_new := jsonb_set(v_new, '{memoryEpoch}', to_jsonb(coalesce((v_row.state ->> 'memoryEpoch')::int, 0) + 1));
  v_new := jsonb_set(v_new, '{settings}', coalesce(v_row.state -> 'settings', v_new -> 'settings'));
  v_version := v_row.version + 1;
  update public.adventure_state set state = v_new, version = v_version, updated_at = v_now where adventure_id = p_adventure_id;

  insert into public.adventure_events (adventure_id, action_id, event_type, payload, source, state_version, created_at)
  values (p_adventure_id, p_action_id, 'ADMIN_FULL_RESET', jsonb_build_object('deletedMemories', v_count), 'admin', v_version, v_now);

  return jsonb_build_object('ok', true, 'duplicate', false, 'state', v_new, 'version', v_version, 'updatedAt', v_now, 'paths', v_paths);
end
$$;

-- Archivos en Storage sin metadatos (subidas interrumpidas) con más de 15 minutos.
create or replace function public.list_orphan_storage_paths(p_adventure_id uuid) returns jsonb
language sql security definer set search_path = '' as $$
  select coalesce(jsonb_agg(o.name order by o.name), '[]'::jsonb)
    from storage.objects o
   where o.bucket_id = 'birthday-memories'
     and o.name like p_adventure_id::text || '/%'
     and o.created_at < now() - interval '15 minutes'
     and not exists (select 1 from public.memories m where m.storage_path = o.name or m.thumbnail_path = o.name)
$$;

-- Crear una aventura (solo desde el SQL Editor; no se expone a anon).
create or replace function public.create_adventure(p_title text, p_recipient text, p_event_date date, p_is_test boolean default false)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.adventures (title, recipient, event_date, is_test) values (p_title, p_recipient, p_event_date, p_is_test)
  returning id into v_id;
  insert into public.adventure_state (adventure_id, state, version) values (v_id, public.udpt_initial_state(), 1);
  return v_id;
end
$$;

-- ─────────────────────────── Permisos ───────────────────────────
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and (p.proname like 'udpt\_%' or p.proname in ('apply_action', 'register_memory', 'update_memory_description',
            'delete_memory', 'reset_adventure_full', 'list_orphan_storage_paths', 'create_adventure'))
  loop
    execute format('revoke all on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then
      execute format('revoke all on function %s from anon', f.sig);
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
      execute format('revoke all on function %s from authenticated', f.sig);
    end if;
  end loop;
end
$$;

grant execute on function public.apply_action(uuid, uuid, text, jsonb, integer, text) to anon, authenticated;
grant execute on function public.register_memory(uuid, jsonb, integer, text) to anon, authenticated;
grant execute on function public.update_memory_description(uuid, uuid, text, text) to anon, authenticated;
grant execute on function public.delete_memory(uuid, uuid, text) to anon, authenticated;
grant execute on function public.reset_adventure_full(uuid, uuid, text, integer) to anon, authenticated;
grant execute on function public.list_orphan_storage_paths(uuid) to anon, authenticated;
