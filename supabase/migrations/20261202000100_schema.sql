-- ════════════════════════════════════════════════════════════════════
-- «Un día para ti» — Esquema base
-- Sin tablas de usuarios/perfiles/sesiones: no hay autenticación.
-- RLS habilitado: el rol anon SOLO puede LEER; todas las escrituras
-- pasan por funciones RPC (ver 20261202000200_rpc.sql).
-- ════════════════════════════════════════════════════════════════════

create table if not exists public.adventures (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 200),
  recipient   text not null check (char_length(recipient) between 1 and 100),
  event_date  date not null,
  is_test     boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.adventures is 'Aventura general. is_test = aventura de pruebas claramente diferenciada.';

create table if not exists public.adventure_state (
  adventure_id uuid primary key references public.adventures (id) on delete cascade,
  state        jsonb not null check (jsonb_typeof(state) = 'object' and state ->> 'schemaVersion' = '1'),
  version      integer not null default 1 check (version >= 1),
  updated_at   timestamptz not null default now()
);

comment on table public.adventure_state is 'Estado dinámico compartido (JSONB). version controla modificaciones simultáneas y nunca se reinicia.';

create table if not exists public.memories (
  id                uuid primary key,
  adventure_id      uuid not null references public.adventures (id) on delete cascade,
  chapter_id        text not null check (chapter_id in ('welcome','breakfast','home','outdoor','lunch','dessert','final','general')),
  activity_id       text check (activity_id is null or activity_id in ('breakfast','ping-pong','massage','mario-kart','outdoor','lunch','dessert','final')),
  storage_path      text not null unique check (char_length(storage_path) <= 300),
  thumbnail_path    text unique check (thumbnail_path is null or char_length(thumbnail_path) <= 300),
  original_filename text check (original_filename is null or char_length(original_filename) <= 255),
  mime_type         text not null check (mime_type in ('image/jpeg','image/png','image/webp')),
  file_size         integer not null check (file_size > 0 and file_size <= 10485760),
  width             integer check (width is null or width > 0),
  height            integer check (height is null or height > 0),
  description       text check (description is null or char_length(description) <= 500),
  uploaded_from     text not null check (uploaded_from in ('participant','admin')),
  processing_status text not null default 'ready' check (processing_status in ('ready','pending')),
  captured_at       timestamptz,
  created_at        timestamptz not null default now()
);

comment on table public.memories is 'Metadatos de fotografías. Los archivos viven en Storage (bucket birthday-memories), nunca en Base64.';
comment on column public.memories.uploaded_from is 'Informativo: participant | admin. No es un rol de seguridad.';

create index if not exists memories_adventure_created_idx on public.memories (adventure_id, created_at);
create index if not exists memories_adventure_chapter_idx on public.memories (adventure_id, chapter_id);

create table if not exists public.adventure_events (
  id            uuid primary key default gen_random_uuid(),
  adventure_id  uuid not null references public.adventures (id) on delete cascade,
  action_id     uuid not null unique,
  event_type    text not null check (char_length(event_type) <= 60),
  payload       jsonb not null default '{}'::jsonb,
  source        text not null check (source in ('participant','admin','system')),
  state_version integer,
  created_at    timestamptz not null default now()
);

comment on table public.adventure_events is 'Historial informativo (no es auditoría de seguridad). action_id garantiza idempotencia.';

create index if not exists adventure_events_adventure_created_idx on public.adventure_events (adventure_id, created_at desc);

-- ─────────────────────────── RLS ───────────────────────────
alter table public.adventures       enable row level security;
alter table public.adventure_state  enable row level security;
alter table public.memories         enable row level security;
alter table public.adventure_events enable row level security;

drop policy if exists "lectura publica de aventuras" on public.adventures;
create policy "lectura publica de aventuras" on public.adventures
  for select to anon, authenticated using (true);

drop policy if exists "lectura publica del estado" on public.adventure_state;
create policy "lectura publica del estado" on public.adventure_state
  for select to anon, authenticated using (true);

drop policy if exists "lectura publica de recuerdos" on public.memories;
create policy "lectura publica de recuerdos" on public.memories
  for select to anon, authenticated using (true);

drop policy if exists "lectura publica del historial" on public.adventure_events;
create policy "lectura publica del historial" on public.adventure_events
  for select to anon, authenticated using (true);

-- Sin políticas de INSERT/UPDATE/DELETE: además se retiran los privilegios.
revoke insert, update, delete, truncate on public.adventures, public.adventure_state, public.memories, public.adventure_events from anon, authenticated;
grant select on public.adventures, public.adventure_state, public.memories, public.adventure_events to anon, authenticated;
