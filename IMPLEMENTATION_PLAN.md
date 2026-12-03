# Plan de implementación — «Un día para ti»

Fuente de requisitos: `SPECIFICATION.md` (v1.0). Fecha del evento: **sábado 5 de diciembre de 2026**.
Fecha de inicio de la implementación: 2 de diciembre de 2026.

Leyenda de estado: ⬜ pendiente · 🟨 en curso · ✅ terminado y verificado · ⚠️ terminado con limitaciones (ver notas)

---

## 0. Decisiones técnicas relevantes

| # | Decisión | Motivo |
|---|---|---|
| D1 | Vite 8 + React 19 + React Router 8 + Tailwind 4 + Motion | Versiones estables actuales (diciembre 2026). |
| D2 | **TypeScript 6.0** (no 7.x) | `typescript-eslint` (requerido para ESLint) soporta `typescript < 6.1`. |
| D3 | Reglas de negocio implementadas **dos veces**: reductor TypeScript puro (`src/domain`) y función PL/pgSQL `udpt_transition` | La especificación exige validación en PostgreSQL; el reductor TS se usa para habilitar/deshabilitar la UI, las pruebas y el modo demostración. Una suite de **paridad** ejecuta los mismos escenarios contra ambos (PGlite) para evitar divergencias. |
| D4 | Un solo RPC `apply_action` con bloqueo de fila, `action_id` idempotente y `expected_version` | Requisito de concurrencia (§24). El cliente reintenta automáticamente un conflicto solo si la parte del estado relevante para la acción no cambió; si cambió, pide confirmar de nuevo. |
| D5 | El mazo de cartas se baraja **en el servidor** al desbloquearse el capítulo 4 (`ORDER BY random()`, equivalente a Fisher-Yates); el reductor TS usa Fisher-Yates | Se genera una sola vez y queda persistido en Supabase. |
| D6 | El costo de una carta nueva es gratis si no hay ninguna carta revelada **habilitada** | Implementa a la vez «la primera es gratis», «si solo hay una opción disponible no gasta comodines» y «nueva elección excepcional sin penalización» cuando el admin deshabilita lo revelado. |
| D7 | `memoryEpoch` dentro del estado; el reinicio completo lo incrementa | Las subidas pendientes antiguas (IndexedDB) no pueden restaurar fotos tras un reinicio completo. La versión del estado nunca se reinicia, así que acciones antiguas tampoco. |
| D8 | Todas las fotos pasan por una cola persistida en IndexedDB (con o sin conexión) | Un solo camino de subida, reintentos idempotentes por `memoryId` (UUID generado en el cliente). |
| D9 | Bucket privado + URLs firmadas (7 días) cacheadas localmente; miniaturas de 480 px | La galería móvil no descarga fotos de 1920 px. Se documenta que no es privacidad real. |
| D10 | Modo demostración local opt-in (`VITE_DEMO_MODE=true`): mismo reductor, `localStorage` + `BroadcastChannel` + IndexedDB | Permite probar todo el recorrido y E2E sin credenciales. Nunca se activa en silencio: sin configuración se muestra una pantalla de error comprensible. |
| D11 | Sin service worker (sin PWA offline) | Riesgo de versiones antiguas en caché durante el evento. Solo `manifest.webmanifest` para “Agregar a inicio”. |
| D12 | Aventura de pruebas separada (`adventures.is_test`) | `VITE_ADVENTURE_ID` decide cuál se usa; el admin muestra un distintivo “MODO PRUEBAS”. |
| D13 | El reinicio de progreso conserva fotos, ajustes y detalles de lugares; restablece disponibilidad | Ver §20.7. |

---

## Fase 1 — Análisis ✅
- [x] Inspección del directorio (solo `SPECIFICATION.md`, repo sin commits).
- [x] Lectura completa de la especificación.
- [x] Herramientas: Node 22.14, npm 10.9; **no** hay Docker, psql ni CLI de Supabase → el SQL se valida con PGlite.
- [x] Este plan.

**Requisitos críticos (P0):** estado compartido único en Supabase, RPC atómico, Realtime, rutas `/cumpleanera` y `/admin`, 7 capítulos, comodines, regalos, fotos compartidas, build.

## Fase 2 — Base técnica ✅
| Tarea | Depende de | Criterio verificable |
|---|---|---|
| 2.1 Proyecto Vite/React/TS, Tailwind, Router, ESLint, Vitest | — | `npm run typecheck`, `npm run lint`, `npm test` corren |
| 2.2 Configuración estática (`src/config/*`) | 2.1 | Textos de la especificación centralizados |
| 2.3 Tipos de dominio + validación zod | 2.1 | Tipos de §22 existen |
| 2.4 Reductor `applyAction` + selectores | 2.3 | Pruebas unitarias de escenarios 3–9, 12, 18–20 |
| 2.5 Migraciones SQL (tablas, RLS, RPC, Storage, Realtime) + seed | 2.4 | PGlite ejecuta migraciones; pruebas de paridad TS↔SQL pasan |
| 2.6 Cliente Supabase + validación de variables de entorno | 2.1 | Pantalla de configuración faltante |
| 2.7 Backend abstracto (Supabase / demo), store, caché local | 2.4, 2.6 | Pruebas del store: conflicto, idempotencia, versión antigua ignorada |

## Fase 3 — Experiencia de cumpleaños ✅
| Tarea | Depende de | Criterio |
|---|---|---|
| 3.1 Layout, navegación inferior, indicador de conexión | 2.7 | Navegación con una mano, safe areas |
| 3.2 Bienvenida (cap. 1) | 3.1 | Inicia aventura, registra flores, confeti, ofrece foto |
| 3.3 Mapa de la aventura | 3.1 | 5 estados de capítulo, sin spoilers |
| 3.4 Capítulos fijos (2, 6) | 3.3 | Revelar → terminar → fotos/omitir |
| 3.5 Orden libre (3) + regalos | 3.3 | 3 actividades en cualquier orden, regalo correcto |
| 3.6 Cartas misteriosas + comodines (4) | 3.3 | Giro, mazo persistente, comodines correctos |
| 3.7 Elección gastronómica (5) | 3.3 | Comodín gastronómico |
| 3.8 Capítulo final (7) + celebración + álbum final | 3.3 | Resumen, regalos, mensaje final |
| 3.9 Colección de regalos | 3.5 | Bloqueado/desbloqueado/recibido, numeración real |

## Fase 4 — Administración y sincronización ✅
| Tarea | Depende de | Criterio |
|---|---|---|
| 4.1 Dashboard | 2.7 | Todos los indicadores de §20.1 |
| 4.2 Itinerario y control de actividades | 4.1 | Habilitar/deshabilitar, override, completar, omitir, capítulo actual |
| 4.3 Comodines, regalos | 4.1 | Ajustes con validación |
| 4.4 Realtime + reconciliación | 2.7 | Cambios en otro dispositivo sin recargar |
| 4.5 Historial de acciones | 2.5 | Eventos en vivo |
| 4.6 Reinicio progreso / completo, respaldo JSON | 4.1 | Doble confirmación, importación validada |

## Fase 5 — Recuerdos ⚠️
| Tarea | Depende de | Criterio |
|---|---|---|
| 5.1 Procesamiento de imágenes (orientación, 1920 px, JPEG, miniatura, EXIF) | 2.1 | Pruebas de cálculo de tamaños |
| 5.2 Cola IndexedDB + subida + registro idempotente | 5.1, 2.7 | Pruebas con `fake-indexeddb`: sin duplicados, offline, epoch |
| 5.3 Galería Polaroid, visor, descripción, descarga, eliminación | 5.2 | |
| 5.4 ZIP, exportación JSON, collage PNG (opcional) | 5.3 | ZIP válido |
| 5.5 Limpieza de archivos huérfanos | 5.2 | RPC `list_orphan_storage_paths` |

## Fase 6 — Diseño y calidad ✅
Ilustraciones SVG originales, animaciones con `prefers-reduced-motion`, 320 px, estados de carga/error.
Revisado visualmente con capturas (Pixel 7 emulado): portada, capítulo de casa, cartas, panel admin.

## Fase 7 — Pruebas y entrega ⚠️
Vitest, paridad PGlite, Playwright (modo demo, viewport móvil, dos pestañas), `tsc`, ESLint, build, README, informe final.

**Notas ⚠️ (Fases 5 y 7):**
- Procesamiento de imagen real (canvas/EXIF/HEIC) sin pruebas unitarias propias: jsdom no decodifica imágenes. Se cubre indirectamente con la E2E de subida.
- Sin pruebas de componentes RTL ni pruebas unitarias del `AdventureStore` (conflictos/idempotencia se prueban a nivel SQL; recorridos de UI y sincronización entre pestañas, por E2E).
- Nada validado contra un Supabase real (sin credenciales) ni en dispositivos físicos.

---

## Registro de avance
- 2026-12-02 — Plan creado.
- 2026-12-02 — Fase 2: proyecto, configuración, dominio, reductor, migraciones SQL + paridad PGlite, backends Supabase/demo, store.
- 2026-12-02 — Fases 3–5: 7 capítulos, mapa, regalos, recuerdos (cola IndexedDB, galería, ZIP, collage), panel admin completo (dashboard, plan, regalos, fotos, ajustes, historial).
- 2026-12-02 — Fase 7: pruebas de cola de subidas, Playwright E2E (3 pruebas), recursos públicos, script QR, README.

### Informe de validación (2026-12-02, resultados reales)
| Comando | Resultado |
|---|---|
| `npm run typecheck` | ✅ 0 errores |
| `npm run lint` | ✅ 0 errores, 6 avisos `react-refresh/only-export-components` |
| `npm test` | ✅ 47 pruebas (25 reglas, 17 paridad SQL/PGlite, 5 cola de subidas) |
| `npm run test:e2e` | ✅ 3 pruebas (redirección/sin enlaces admin; recorrido completo móvil + 2ª pestaña + recarga; subida de foto persistente) |
| `npm run build` | ✅ build de producción en `dist/` |

**Errores encontrados y corregidos:** expectativa errónea de `receivedGiftOrder`; polyfill `matchMedia` en entorno node; botón anidado en enlace (ChapterDone); efecto en render (PhotoViewer); botón de regalo activo antes de abrir la caja; tipos de `activityDetails` y de opciones del selector de fotos admin; carreras en las pruebas E2E (esperar confirmación antes de recargar).
