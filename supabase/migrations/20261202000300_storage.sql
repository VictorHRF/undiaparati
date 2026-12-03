-- ════════════════════════════════════════════════════════════════════
-- «Un día para ti» — Supabase Storage
-- Bucket PRIVADO: la lectura usa URLs firmadas. Como cualquier cliente
-- anónimo puede pedir una URL firmada, esto NO es privacidad real.
-- Las políticas limitan las operaciones al bucket, a carpetas de
-- aventuras existentes y a nombres UUID (.jpg / -thumb.jpg).
-- No hay política UPDATE: los archivos nunca se sobrescriben.
-- ════════════════════════════════════════════════════════════════════

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('birthday-memories', 'birthday-memories', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "udpt leer recuerdos" on storage.objects;
create policy "udpt leer recuerdos" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'birthday-memories'
    and exists (select 1 from public.adventures a where a.id::text = (storage.foldername(name))[1])
  );

drop policy if exists "udpt subir recuerdos" on storage.objects;
create policy "udpt subir recuerdos" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'birthday-memories'
    and array_length(storage.foldername(name), 1) = 2
    and exists (select 1 from public.adventures a where a.id::text = (storage.foldername(name))[1])
    and (storage.foldername(name))[2] = any (array['welcome','breakfast','ping-pong','massage','mario-kart','outdoor','lunch','dessert','final','general'])
    and storage.filename(name) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(-thumb)?\.jpg$'
  );

drop policy if exists "udpt borrar recuerdos" on storage.objects;
create policy "udpt borrar recuerdos" on storage.objects
  for delete to anon, authenticated
  using (
    bucket_id = 'birthday-memories'
    and exists (select 1 from public.adventures a where a.id::text = (storage.foldername(name))[1])
  );
