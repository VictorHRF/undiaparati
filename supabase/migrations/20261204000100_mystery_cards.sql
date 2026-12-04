-- ════════════════════════════════════════════════════════════════════
-- «Un día para ti» — Tarjetas misteriosas (incremental, no destructiva)
--
-- Qué cambia:
--  1. El estado JSONB admite la clave opcional "mystery":
--       { breakfastCard, dessertCard, homeRounds: [{ round, cardIndex, activityId, revealedAt }] }
--     Los estados existentes NO se reescriben: la clave se crea la primera vez
--     que se usa (public.udpt_ensure_mystery).
--  2. Nueva acción DRAW_HOME_ACTIVITY: sortea EN EL SERVIDOR, de forma atómica
--     (dentro de apply_action, con la fila bloqueada y control de versión), una
--     actividad pendiente del capítulo en casa y la deja en curso.
--  3. REVEAL_FIXED_ACTIVITY acepta un "cardIndex" opcional (desayuno y postre).
--     Sin cardIndex se comporta exactamente igual que antes.
--
-- Cómo: la transición original se conserva intacta con el nombre
-- udpt_transition_v1 y la nueva udpt_transition la envuelve. No se tocan
-- tablas, fotografías ni registros.
--
-- ⚠️ Replica src/domain/adventureRules.ts (lo verifica src/tests/sqlParity.test.ts).
-- Es idempotente: puede ejecutarse más de una vez.
-- ════════════════════════════════════════════════════════════════════

-- ─────────────────────────── Estado inicial ───────────────────────────
-- ⚠️ Debe coincidir con src/domain/initialState.ts.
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
    'memoryEpoch', 0,
    'mystery', jsonb_build_object('breakfastCard', null, 'dessertCard', null, 'homeRounds', '[]'::jsonb)
  )
$$;

-- ─────────────────────────── Utilidades ───────────────────────────
create or replace function public.udpt_mystery_card_count() returns integer
language sql immutable set search_path = '' as $$ select 3 $$;

create or replace function public.udpt_ensure_mystery(s jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(s -> 'mystery') = 'object' then s
    else jsonb_set(s, '{mystery}', jsonb_build_object('breakfastCard', null, 'dessertCard', null, 'homeRounds', '[]'::jsonb))
  end
$$;

-- Validación de la clave opcional "mystery" en respaldos importados.
create or replace function public.udpt_valid_mystery(m jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare r jsonb; v_max integer := public.udpt_mystery_card_count() - 1;
begin
  if public.udpt_jnull(m) then return true; end if;
  if jsonb_typeof(m) <> 'object' then return false; end if;
  if not (public.udpt_jnull(m -> 'breakfastCard') or public.udpt_is_int(m -> 'breakfastCard', 0, v_max)) then return false; end if;
  if not (public.udpt_jnull(m -> 'dessertCard') or public.udpt_is_int(m -> 'dessertCard', 0, v_max)) then return false; end if;
  if jsonb_typeof(m -> 'homeRounds') is distinct from 'array' or jsonb_array_length(m -> 'homeRounds') > 20 then return false; end if;
  for r in select x from jsonb_array_elements(m -> 'homeRounds') x loop
    if jsonb_typeof(r) <> 'object'
       or not public.udpt_is_int(r -> 'round', 1, 10)
       or not public.udpt_is_int(r -> 'cardIndex', 0, v_max)
       or jsonb_typeof(r -> 'activityId') is distinct from 'string'
       or not (r ->> 'activityId') = any(public.udpt_home_activities()) then
      return false;
    end if;
  end loop;
  return true;
end
$$;

-- ─────────────────────────── Transición original → _v1 ───────────────────────────
do $$
begin
  if to_regprocedure('public.udpt_transition_v1(jsonb,text,jsonb,timestamptz)') is null then
    alter function public.udpt_transition(jsonb, text, jsonb, timestamptz) rename to udpt_transition_v1;
  end if;
end
$$;

-- ─────────────────────────── Nueva transición (envoltura) ───────────────────────────
create or replace function public.udpt_transition(p_state jsonb, p_type text, p_payload jsonb, p_now timestamptz)
returns jsonb
language plpgsql volatile set search_path = '' as $$
declare
  s jsonb := p_state;
  p jsonb := coalesce(p_payload, '{}'::jsonb);
  ts jsonb := to_jsonb(p_now);
  v_id text;
  v_card integer;
  v_round integer;
  v_max integer := public.udpt_mystery_card_count() - 1;
begin
  -- Sorteo de la siguiente actividad en casa (una vez por ronda, persistido).
  if p_type = 'DRAW_HOME_ACTIVITY' then
    perform public.udpt_require_started(s);
    if not public.udpt_is_int(p -> 'cardIndex', 0, v_max) then
      perform public.udpt_raise('INVALID_ACTION', 'Tarjeta inválida.');
    end if;
    v_card := (p ->> 'cardIndex')::integer;
    perform public.udpt_require_accessible(s, 'home');
    perform public.udpt_require_no_current(s);
    select x into v_id
      from unnest(public.udpt_home_activities()) x
     where not public.udpt_is_done(s -> 'activities' -> x ->> 'status')
       and (s -> 'activities' -> x ->> 'status') is distinct from 'IN_PROGRESS'
     order by random()
     limit 1;
    if v_id is null then perform public.udpt_raise('ALREADY_DONE', 'Las tres aventuras ya se descubrieron.'); end if;
    select count(*)::int + 1 into v_round
      from unnest(public.udpt_home_activities()) x
     where public.udpt_is_done(s -> 'activities' -> x ->> 'status');
    s := public.udpt_start_activity(s, v_id, ts);
    s := public.udpt_ensure_mystery(s);
    s := jsonb_set(s, '{mystery,homeRounds}', (s -> 'mystery' -> 'homeRounds')
         || jsonb_build_array(jsonb_build_object('round', v_round, 'cardIndex', v_card, 'activityId', v_id, 'revealedAt', ts)));
    return s;
  end if;

  if p_type = 'ADMIN_RESTORE_STATE' and not public.udpt_valid_mystery(p -> 'state' -> 'mystery') then
    perform public.udpt_raise('INVALID_STATE', 'El respaldo no tiene un formato válido.');
  end if;

  s := public.udpt_transition_v1(p_state, p_type, p_payload, p_now);

  -- Tarjeta elegida en desayuno / postre (opcional, validada tras las reglas originales).
  if p_type = 'REVEAL_FIXED_ACTIVITY' and not public.udpt_jnull(p -> 'cardIndex') then
    v_id := p ->> 'activityId';
    if v_id not in ('breakfast', 'dessert') or not public.udpt_is_int(p -> 'cardIndex', 0, v_max) then
      perform public.udpt_raise('INVALID_ACTION', 'Tarjeta inválida.');
    end if;
    s := public.udpt_ensure_mystery(s);
    s := jsonb_set(s, array['mystery', v_id || 'Card'], to_jsonb((p ->> 'cardIndex')::integer));
  end if;

  return s;
end
$$;

-- ─────────────────────────── RPC: apply_action ───────────────────────────
-- Idéntica a la versión anterior; solo agrega el resultado del sorteo
-- (DRAW_HOME_ACTIVITY) al evento para el historial del administrador.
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
    when 'DRAW_HOME_ACTIVITY' then jsonb_build_object('activityId', v_new -> 'currentActivityId',
      'round', v_new -> 'mystery' -> 'homeRounds' -> -1 -> 'round')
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

-- ─────────────────────────── Permisos ───────────────────────────
-- Las funciones nuevas nacen con EXECUTE para PUBLIC: se revoca igual que en 20261202000200_rpc.sql.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and (p.proname like 'udpt\_%' or p.proname = 'apply_action')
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
