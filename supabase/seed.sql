-- ════════════════════════════════════════════════════════════════════
-- «Un día para ti» — Datos iniciales
-- Crea DOS aventuras: la REAL y una de PRUEBAS claramente diferenciada.
-- Ejecuta UNA sola vez y copia los UUID que aparecen al final:
--   • VITE_ADVENTURE_ID de producción  → aventura real (is_test = false)
--   • VITE_ADVENTURE_ID local/preview  → aventura de pruebas (is_test = true)
-- ════════════════════════════════════════════════════════════════════
do $$
begin
  if not exists (select 1 from public.adventures where is_test = false) then
    perform public.create_adventure('Un día para ti', 'Yani', date '2026-12-05', false);
  end if;
  if not exists (select 1 from public.adventures where is_test = true) then
    perform public.create_adventure('Un día para ti — PRUEBAS', 'Yani', date '2026-12-05', true);
  end if;
end
$$;

select id, title, is_test, created_at from public.adventures order by is_test, created_at;
