# Un día para ti

«Un día para ti» es una aventura de cumpleaños interactiva para el celular. Yani la abre escaneando un código QR. A lo largo del día va descubriendo actividades, elige su recorrido, usa comodines, desbloquea regalos y guarda fotografías. Al mismo tiempo, el organizador sigue y ajusta todo desde `/admin`. Los dos teléfonos comparten **una sola aventura y un solo álbum** a través de Supabase. No hay cuentas, contraseñas ni pantallas de inicio de sesión.

> La especificación completa está en [`SPECIFICATION.md`](SPECIFICATION.md). El plan y el registro de avance están en [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).

---

## Arquitectura

```
Navegador (React SPA en Vercel)
 ├─ /cumpleanera  ─┐
 ├─ /admin        ─┤  AdventureStore (estado observable + caché local)
 │                 │    ├─ SupabaseBackend  → RPC apply_action / register_memory / …
 │                 │    │                     Realtime (postgres_changes)
 │                 │    │                     Storage (bucket privado + URLs firmadas)
 │                 │    └─ DemoBackend      → localStorage + BroadcastChannel (solo pruebas)
 │                 └─ UploadQueue (IndexedDB) → archivo → miniatura → metadatos
Supabase
 ├─ Postgres: adventures, adventure_state (jsonb + version), memories, adventure_events
 ├─ RPC SECURITY DEFINER: toda escritura pasa por funciones validadas
 ├─ RLS: anon solo puede LEER; INSERT/UPDATE/DELETE directos revocados
 ├─ Realtime: publicación de las 3 tablas
 └─ Storage: bucket privado birthday-memories
```

**Decisiones clave**

- **Supabase es la única fuente de verdad.** Cada acción se envía al RPC `apply_action`. El RPC bloquea la fila (`FOR UPDATE`), revisa idempotencia por `action_id`, verifica `expected_version` y aplica la transición. Después incrementa `version` y registra un evento. LocalStorage solo guarda en caché el último estado confirmado.
- **Las reglas existen dos veces:** en TypeScript (`src/domain/adventureRules.ts`, para validar en la UI y dar respuesta inmediata) y en PL/pgSQL (`udpt_transition`, la versión autoritativa). Una prueba de **paridad** ejecuta los mismos recorridos contra las dos con PGlite (Postgres en WASM).
- **El mazo de cartas se baraja en el servidor** una sola vez y queda guardado, así que recargar no cambia el orden.
- **Conflictos:** si otro dispositivo cambió el estado, se recarga el estado. La acción se reintenta sola únicamente si la parte relevante del estado no cambió; si cambió, se pide confirmar de nuevo.
- **Fotos:** se procesan en el teléfono (orientación EXIF, máximo 1920 px, JPEG de aprox. 0.5–1 MB y una miniatura de 480 px). Se guardan primero en IndexedDB y luego se suben. Una foto no se pierde si se corta la red.

## Tecnologías

React 19 · Vite 8 · TypeScript 6 · Tailwind CSS 4 · React Router 8 · Motion · Lucide · canvas-confetti · zod · JSZip · Supabase (Postgres, Realtime, Storage, RPC, RLS) · Vitest + Testing Library + fake-indexeddb · PGlite · Playwright.

## Estructura

```
src/
  app/            router, apps lazy (participante / admin), pantallas de error
  config/         ★ PERSONALIZACIÓN: textos, actividades, regalos, capítulos, fecha
  domain/         reglas puras, selectores, validación zod, estado inicial
  services/       backends (Supabase / demo), imágenes, cola de subidas, exportación
  context/        AdventureStore (sincronización, reintentos, reconciliación)
  components/     UI (capítulos, regalos, recuerdos, admin, ilustraciones SVG)
  pages/          participant/* y admin/*
supabase/
  migrations/     esquema, RPC, Storage, Realtime
  seed.sql        crea la aventura REAL y la de PRUEBAS
e2e/              Playwright (modo demo)
scripts/          generate-qr.mjs, generate-icon.mjs
```

---

## Requisitos

- Node.js ≥ 20.19 (desarrollado con Node 22) y npm.
- Un proyecto de Supabase (el plan gratuito basta para un día).
- Una cuenta de Vercel para el despliegue.

## Instalación y comandos

```bash
npm install
cp .env.example .env.local      # completa los valores (ver abajo)

npm run dev           # desarrollo contra Supabase
npm run dev:demo      # demo local SIN Supabase (datos solo en este navegador)
npm run typecheck     # TypeScript
npm run lint          # ESLint
npm test              # Vitest: reglas, paridad SQL (PGlite), cola de subidas
npm run test:e2e      # Playwright en modo demo (instala antes: npx playwright install chromium)
npm run build         # build de producción en dist/
npm run preview       # sirve dist/
npm run validate      # typecheck + lint + test + build
```

---

## Configuración de Supabase

1. **Crea un proyecto** en <https://supabase.com>.
2. **Ejecuta las migraciones** en orden. Puedes usar el **SQL Editor** (pega cada archivo y ejecútalo) o la CLI (`supabase link` + `supabase db push`):
   1. `supabase/migrations/20261202000100_schema.sql`: tablas, índices y RLS.
   2. `supabase/migrations/20261202000200_rpc.sql`: reglas y funciones RPC.
   3. `supabase/migrations/20261202000300_storage.sql`: bucket privado `birthday-memories` y sus políticas.
   4. `supabase/migrations/20261202000400_realtime.sql`: publicación Realtime.
   5. `supabase/migrations/20261204000100_mystery_cards.sql`: tarjetas misteriosas (sorteo atómico de las rondas en casa y tarjeta elegida en desayuno/postre). Es incremental e idempotente: no modifica tablas ni datos existentes.
3. **Crea los datos iniciales** ejecutando `supabase/seed.sql` (es idempotente). Al final muestra dos UUID:
   - `is_test = false` es la aventura **REAL**.
   - `is_test = true` es la aventura de **PRUEBAS**. Tiene una franja amarilla en `/admin`.
4. **Storage:** la migración 3 crea el bucket privado (límite de 10 MB; JPEG, PNG o WebP). Revisa en *Storage* que exista `birthday-memories`. Las rutas siguen el formato `{adventureId}/{carpeta}/{uuid}.jpg`.
5. **Realtime:** la migración 4 agrega las tablas a `supabase_realtime`. Revisa en *Database → Publications* que estén `adventure_state`, `memories` y `adventure_events`.
6. **Claves:** en *Project Settings → API* copia la **URL** y la **publishable key** (`sb_publishable_…`; también sirve la clave `anon` antigua).
   **Nunca** uses la `service_role` ni la secret key en el frontend. La app la rechaza si detecta una.

### Variables de entorno

| Variable | Descripción |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Clave pública |
| `VITE_ADVENTURE_ID` | UUID de la aventura (PRUEBAS en local/preview, REAL en producción) |
| `VITE_DEMO_MODE` | `true` solo para demo local sin Supabase |

Todas las `VITE_*` son **públicas**: se incluyen en el JavaScript que descarga el navegador. Si falta alguna, la app muestra una pantalla de configuración; nunca entra en modo demo sin avisar.

---

## Rutas

| Ruta | Uso |
|---|---|
| `/` | Redirige a `/cumpleanera` |
| `/cumpleanera` | Bienvenida o mapa de la aventura |
| `/cumpleanera/capitulo/:id` | Capítulos (`breakfast`, `home`, `outdoor`, `lunch`, `dessert`, `final`) |
| `/cumpleanera/regalos` | Colección de regalos |
| `/cumpleanera/recuerdos` | Álbum compartido |
| `/cumpleanera/final` | «Los recuerdos de nuestro día» |
| `/admin` | Panel: inicio, plan, regalos, fotos, ajustes, historial |

La experiencia de la cumpleañera no tiene enlaces al panel. Eso **no es seguridad**; consulta la sección sobre acceso anónimo.

## Personalización

Todo está en `src/config/`:

- `adventure.ts`: nombre de la app, destinataria, fecha, foto de portada opcional (`welcomePhotoUrl`) y comodines iniciales.
- `messages.ts`: todos los textos visibles.
- `chapters.ts`: capítulos, títulos misteriosos e itinerario.
- `activities.ts`: actividades, opciones exteriores y de comida (nombre, pista, lugar, dirección, enlace de mapa e `imageUrl` opcional).
- `gifts.ts`: regalos y sus mensajes.
- `theme.ts`: referencia de la paleta. Los valores que se usan de verdad están en `src/index.css` (`@theme`).

**Imágenes:** por defecto se usan ilustraciones SVG originales (`src/components/illustrations/`). Para usar una foto, coloca el archivo en `public/images/` y escribe su ruta en `imageUrl`. Ten en cuenta que todo lo que está en `public/` es **descargable por cualquiera** que conozca la URL, así que no pongas ahí fotos privadas. Las fotos del día se guardan en el bucket privado.

Si cambias los IDs de actividades u opciones, tendrás que modificar también las migraciones SQL, porque las listas se validan en el servidor.

## Funcionamiento

### Administrador (`/admin`)

- **Inicio:** estado de sincronización, versión, progreso, actividad en curso, comodines y acciones recientes.
- **Plan:**
  - Itinerario completo.
  - Por capítulo: hacerlo actual, desbloquearlo u omitirlo.
  - Por actividad: completarla u omitirla.
  - Por opción: habilitarla o deshabilitarla, fijarla y confirmarla, o editar lugar, dirección y mapa.
  - Reabrir una elección y cambiar el nivel de misterio (pistas visibles u ocultas).
- **Regalos:** correcciones manuales (bloquear, desbloquear, marcar recibido).
- **Fotos:** subir fotos a un capítulo concreto, eliminarlas, descargar el ZIP y limpiar archivos huérfanos.
- **Ajustes:** corregir comodines, exportar o importar el respaldo JSON, borrar la caché local y las acciones de reinicio.
- **Historial:** todas las acciones, en lenguaje claro y en tiempo real.

Las acciones delicadas piden confirmación. Todas pasan por los mismos RPC que valida el servidor.

### Comodines

- **Exteriores (2 de inicio).** Hay 5 cartas boca abajo. La primera revelación es gratis; cada carta nueva cuesta 1 comodín. Siempre se puede volver a una carta ya revelada sin costo. Si todas las reveladas se deshabilitan, la siguiente revelación vuelve a ser gratis.
- **Gastronómico (1).** Elegir comida es gratis. Cambiar de opción cuesta el comodín, salvo que la opción actual haya sido deshabilitada por el organizador. Confirmar cierra la elección.
- El administrador puede otorgar, quitar o devolver comodines.

### Fotografías

- Se toman con la cámara o se eligen de la galería; se pueden elegir varias a la vez.
- Se procesan en el teléfono, se guardan en IndexedDB y se suben en este orden: archivo, miniatura y metadatos.
- Si no hay conexión, quedan «pendientes». Se reintentan al recuperar la red, al volver a la pestaña y cada 20 segundos mientras la app está abierta. **No** hay subida en segundo plano con la app cerrada.
- Se ven con URLs firmadas que duran 7 días; el bucket es privado.
- Se pueden descargar una por una o en un ZIP (incluye `recuerdos.json`). Si se desea, también se puede generar un collage en PNG.
- **HEIC:** solo funciona si el navegador del teléfono puede decodificarlo. En iPhone, la cámara del navegador suele entregar JPEG. Si no se puede decodificar, la app muestra un mensaje claro. Esto no se ha validado en dispositivos reales.

### Sincronización

- **Realtime:** cambios en `adventure_state`, `memories` y `adventure_events`.
- **Reconciliación:** se consulta de nuevo el estado al reconectar, al volver a la pestaña, al recuperar internet y cada 60 segundos. Los estados con una versión más antigua se ignoran.
- **Idempotencia:** cada toque genera un `action_id`. Si se repite por un reintento de red, no se aplica dos veces.
- **Conflictos:** dos teléfonos que actúan a la vez se serializan con un bloqueo de fila y con `expected_version`.
- **Indicador:** muestra cargando, sincronizado, guardando, reconectando, sin conexión o error.
- **Sin conexión, las acciones no se ponen en cola.** La app avisa y no aplica la acción, para evitar estados divergentes. Solo las fotos se encolan.

### Respaldo

- En **Ajustes → Exportar JSON** se descargan el progreso, los metadatos de las fotos y el historial. **Importar respaldo** valida el archivo y lo restaura; las fotos no cambian.
- En **Fotos → Descargar álbum** se obtiene un ZIP con todas las fotos.
- **Te recomendamos descargar el álbum al terminar el día.** El almacenamiento depende de que el proyecto de Supabase siga existiendo y disponible. Los proyectos gratuitos se pausan tras un tiempo sin uso, y si el proyecto se borra, se pierden las fotos.

### Reinicio

- **Reiniciar progreso:** borra capítulos, elecciones, cartas, comodines y regalos. Conserva las fotos y los datos de los lugares. La versión del estado nunca vuelve a 0.
- **Reinicio completo:** pide dos confirmaciones y escribir `BORRAR TODO`. Además elimina **todas** las fotos (metadatos y archivos) e incrementa `memoryEpoch`. Con eso, las fotos pendientes de cualquier teléfono se descartan y no «resucitan».

---

## Preparación del cumpleaños

1. Ensaya todo el recorrido con la aventura de **PRUEBAS** (`VITE_ADVENTURE_ID` de pruebas en local o en un *Preview* de Vercel), usando los dos teléfonos.
2. Revisa lugares, direcciones y enlaces de mapa en **/admin → Plan → Datos**.
3. En producción, usa la aventura **REAL**. Comprueba en `/admin` que **no** aparece la franja amarilla y que la aventura está «Sin comenzar». Si hace falta, usa *Reiniciar progreso*.
4. Genera el QR de `/cumpleanera` e imprímelo en la tarjeta.
5. El día del evento, ten `/admin` abierto en tu teléfono y revisa que el indicador diga «Sincronizado».
6. Al terminar, descarga el álbum ZIP y el respaldo JSON.

## Despliegue en Vercel

1. Sube el repositorio a GitHub, GitLab o Bitbucket e impórtalo en Vercel. Detectará Vite: el comando de build es `npm run build` y la carpeta de salida es `dist`.
2. En *Settings → Environment Variables*, define las tres variables `VITE_*`:
   - **Production:** el UUID de la aventura REAL.
   - **Preview/Development:** el UUID de la aventura de PRUEBAS.
3. Despliega. `vercel.json` incluye:
   - la reescritura SPA, para que recargar `/cumpleanera/regalos` funcione;
   - la cabecera `X-Robots-Tag: noindex`;
   - caché inmutable para `/assets`.

Si cambias una variable, tienes que volver a desplegar, porque se incrustan en el momento del build.

## Código QR

```bash
npm run qr -- https://TU-DOMINIO.vercel.app
```

El script genera `qr/cumpleanera.{png,svg}` y `qr/admin.{png,svg}` (la carpeta está en `.gitignore`). La URL es obligatoria: el script no supone ningún dominio. **No imprimas el QR de `/admin`** donde otras personas puedan verlo.

---

## Implicaciones del acceso anónimo (léelo)

Esta app **no tiene autenticación**, por decisión explícita de la especificación. En consecuencia:

- **Cualquier persona que obtenga la URL y el UUID** (que van dentro del JavaScript público) puede hacer, mediante la clave pública, lo mismo que la app:
  - leer el estado y ver las fotos (con URLs firmadas);
  - subir fotos;
  - ejecutar acciones, **incluidas las administrativas y el reinicio completo**.
- `/admin` **no** está protegido. No tener enlaces visibles, usar `noindex`, `robots.txt` o UUID difíciles de adivinar **no son medidas de seguridad**.
- Lo que sí protege el diseño:
  - no se pueden escribir tablas directamente;
  - toda escritura pasa por RPC que validan las reglas;
  - el bucket es privado, con rutas, tipos y tamaños limitados;
  - nunca se expone la `service_role`.
- **Recomendaciones:**
  - comparte la URL solo con la cumpleañera;
  - no publiques capturas que muestren el UUID;
  - tras el evento, descarga el álbum y, si quieres, pausa el proyecto o rota la clave publicable.

## Cuotas y disponibilidad

- El plan gratuito de Supabase tiene límites de almacenamiento, de transferencia y de conexiones Realtime. Con fotos de aprox. 0.5–1 MB, unas cientos de fotos caben sin problema, pero revisa las cuotas vigentes en tu panel.
- Si se alcanza el límite, la subida falla con un mensaje claro y la foto queda pendiente en el teléfono.
- Los proyectos gratuitos inactivos se pausan. Para conservar los recuerdos, **descarga el ZIP**.

## Limitaciones conocidas

- No se ha validado contra un proyecto de Supabase real, porque no había credenciales disponibles. El SQL se probó con PGlite (Postgres en WASM) y simulaciones de los esquemas `storage` y los roles. Realtime, Storage real y las URLs firmadas solo se probaron en modo demo. **Haz un ensayo completo con la aventura de PRUEBAS antes del día.**
- La concurrencia real entre conexiones no se probó (PGlite usa una sola conexión). La serialización depende de `FOR UPDATE` y de `expected_version`.
- No hay modo offline completo ni service worker: las acciones requieren conexión, y solo las fotos se encolan.
- HEIC/HEIF depende del navegador.
- No se ha probado en dispositivos físicos iOS/Android. Las pruebas E2E usan Chromium con emulación de Pixel 7.
- El collage es básico (una cuadrícula en un canvas).
- ESLint muestra 6 avisos `react-refresh/only-export-components` que solo afectan a la recarga en caliente durante el desarrollo.
