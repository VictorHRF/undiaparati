-- ════════════════════════════════════════════════════════════════════
-- «Un día para ti» — Supabase Realtime (postgres_changes)
-- Realtime respeta RLS: anon puede leer estas tablas.
-- ════════════════════════════════════════════════════════════════════
do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach t in array array['adventure_state', 'memories', 'adventure_events'] loop
    if not exists (
      select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end
$$;
