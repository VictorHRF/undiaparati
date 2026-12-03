# PROYECTO: UN DÍA PARA TI

## Especificación funcional, técnica, visual y narrativa

**Versión:** 1.0  
**Fecha del evento:** 5 de diciembre de 2026  
**Destinataria:** Yani  
**Ubicación:** Cuernavaca, Morelos, México

---

# 1. ROL Y OBJETIVO DEL DESARROLLO

Actúa como un equipo senior de desarrollo de software especializado en:

- Arquitectura de aplicaciones web.
- Desarrollo frontend con React y TypeScript.
- Desarrollo backend mediante Supabase y PostgreSQL.
- Sincronización de información en tiempo real.
- Diseño UI/UX mobile-first.
- Diseño de experiencias interactivas.
- Gamificación.
- Animaciones y transiciones.
- Persistencia y gestión de estado.
- Almacenamiento de archivos multimedia.
- Pruebas automatizadas.
- Despliegue de aplicaciones web.

Tu objetivo es diseñar, desarrollar, probar y entregar una aplicación web completamente funcional llamada **«Un día para ti»**.

No quiero únicamente una propuesta de arquitectura, un prototipo visual, componentes aislados o una demostración con datos simulados.

Quiero que construyas el proyecto completo, implementes las funcionalidades descritas en este documento, configures la integración con Supabase, realices las validaciones correspondientes y prepares la aplicación para su despliegue en Vercel.

Si tienes acceso a herramientas de programación, terminal y sistema de archivos, utiliza directamente dichas herramientas para desarrollar el proyecto.

Toma decisiones técnicas razonables cuando existan detalles menores sin especificar, documentando las decisiones relevantes.

Prioriza la calidad visual, la facilidad de uso, la estabilidad, la sincronización de información y la experiencia emocional de la aplicación.

---

# 2. CONTEXTO DEL PROYECTO

El sábado 5 de diciembre de 2026 es el cumpleaños de mi novia, Yani.

He organizado un día completo de actividades, experiencias, regalos y sorpresas para compartir con ella.

Quiero complementar esta celebración con una aplicación web personalizada que transforme el cumpleaños en una aventura interactiva.

Al recogerla por la mañana, le entregaré un ramo de flores y una tarjeta física con un mensaje romántico y un código QR.

El código QR la dirigirá directamente a la aplicación, donde podrá comenzar a descubrir las actividades que he preparado para ella.

Durante el día, Yani podrá utilizar la aplicación para:

- Descubrir actividades sorpresa.
- Elegir el orden de determinadas actividades.
- Seleccionar aventuras mediante mecánicas de azar.
- Utilizar comodines para cambiar decisiones.
- Elegir qué tipo de comida desea.
- Desbloquear regalos físicos.
- Recibir mensajes personalizados.
- Consultar el progreso del cumpleaños.
- Tomar fotografías.
- Guardar recuerdos.
- Consultar un álbum al finalizar el día.

Por mi parte, utilizaré la misma aplicación desde mi propio teléfono mediante una interfaz administrativa independiente.

Desde mi celular podré:

- Consultar su progreso en tiempo real.
- Visualizar sus decisiones.
- Administrar las actividades disponibles.
- Resolver imprevistos.
- Otorgar comodines adicionales.
- Modificar elecciones cuando sea necesario.
- Administrar los regalos.
- Agregar fotografías al álbum compartido.

Ambos celulares estarán conectados a la misma aventura y compartirán toda la información mediante Supabase.

La aplicación debe conservar su utilidad después del cumpleaños, permitiéndonos regresar a consultar los momentos y fotografías que compartimos.

## Concepto fundamental

La aplicación no debe sentirse como una agenda, un calendario, un administrador de tareas ni un sistema empresarial.

Debe sentirse como una combinación entre:

- Una carta de amor digital.
- Una aventura interactiva personalizada.
- Un pequeño videojuego narrativo.
- Una colección de regalos y sorpresas.
- Un álbum de recuerdos.

La aplicación debe acompañar el cumpleaños, no convertirse en el centro de atención.

Las interacciones deben ser breves y agradables, permitiendo que Yani descubra una actividad, guarde un recuerdo y después deje el teléfono para disfrutar la experiencia real.

---

# 3. INFORMACIÓN GENERAL

| Propiedad | Valor |
|---|---|
| Nombre | Un día para ti |
| Destinataria | Yani |
| Fecha | 5 de diciembre de 2026 |
| Idioma | Español de México |
| Ubicación | Cuernavaca, Morelos, México |
| Plataforma | Aplicación web responsive |
| Dispositivos principales | Dos teléfonos móviles |
| Número de aventuras | Una aventura compartida |
| Interfaces | Cumpleañera y administrador |
| Autenticación | No requerida |
| Registro de usuarios | No requerido |
| Contraseñas o PIN | No requeridos |
| Capítulos | 7 |
| Regalos físicos | 5 |
| Comodines exteriores | 2 |
| Comodines gastronómicos | 1 |
| Backend | Supabase |
| Almacenamiento de imágenes | Supabase Storage |
| Sincronización | Supabase Realtime |
| Despliegue | Vercel |

La aplicación debe poder utilizarse antes del cumpleaños para realizar pruebas y después del evento para consultar los recuerdos.

No debe depender de que la fecha del dispositivo coincida con la fecha del cumpleaños.

---

# 4. ARQUITECTURA GENERAL

Implementar una única aplicación web con dos interfaces independientes que consuman el mismo backend.

La arquitectura será:

```text
Celular de Yani                Celular del organizador
/cumpleanera                   /admin
        │                              │
        └──────────────┬───────────────┘
                       │
               React + TypeScript
                  Vite + Vercel
                       │
                 Supabase Client
                       │
        ┌──────────────┼───────────────┐
        │              │               │
   PostgreSQL       Realtime         Storage
        │              │               │
     Progreso      Sincronización   Fotografías
     Decisiones    Actualizaciones  Recuerdos
     Regalos       en tiempo real   Imágenes
     Comodines
```

Supabase será la fuente principal y definitiva de información.

No deben existir aventuras independientes para cada navegador.

Abrir la aplicación desde un tercer dispositivo debe recuperar exactamente la misma aventura compartida.

Las modificaciones realizadas desde un dispositivo deben reflejarse en el otro mediante sincronización en tiempo real.

No implementar un servidor backend independiente utilizando Node.js, Express, Java u otras tecnologías.

Utilizar Supabase como Backend as a Service.

---

# 5. STACK TECNOLÓGICO

Utiliza preferentemente las siguientes tecnologías.

## Frontend

- React.
- Vite.
- TypeScript.
- Tailwind CSS.
- React Router.
- Motion para animaciones y transiciones.
- Lucide React para iconografía.
- Canvas Confetti para celebraciones.

## Backend

- Supabase.
- PostgreSQL.
- Supabase Realtime.
- Supabase Storage.
- Funciones RPC de PostgreSQL.
- Row Level Security.

## Almacenamiento local complementario

- LocalStorage para una copia del último estado conocido.
- IndexedDB para fotografías pendientes de subir.
- Service Worker o estrategia PWA, únicamente si puede implementarse y validarse adecuadamente.

## Gestión de imágenes

- APIs nativas del navegador para procesamiento de imágenes.
- Compresión y redimensionamiento antes de subir fotografías.
- Librerías adicionales de procesamiento cuando estén justificadas.
- JSZip o una alternativa equivalente para descargar el álbum completo.

## Pruebas

- Vitest.
- React Testing Library.
- Playwright para pruebas end-to-end si el entorno lo permite.
- ESLint.
- Validación de TypeScript.

## Infraestructura

- Git.
- GitHub.
- Vercel.
- Supabase.

Utiliza versiones estables y compatibles.

No incorpores dependencias innecesarias ni arquitecturas excesivamente complejas.

## Tecnologías y servicios excluidos

No utilizar:

- Supabase Auth.
- Firebase.
- Firebase Authentication.
- Cloudinary.
- Google Drive como almacenamiento de la aplicación.
- Dropbox.
- Servicios externos de almacenamiento adicionales.
- Sistemas de registro de usuarios.
- Servidores backend independientes.
- Servicios de pago como requisito obligatorio.

---

# 6. RUTAS Y MODOS DE FUNCIONAMIENTO

Implementar las siguientes rutas principales:

| Ruta | Propósito |
|---|---|
| `/` | Redirección automática a `/cumpleanera` |
| `/cumpleanera` | Experiencia interactiva de Yani |
| `/admin` | Panel del organizador |

Las rutas internas adicionales podrán implementarse cuando resulte conveniente.

Ejemplos:

```text
/cumpleanera
/cumpleanera/aventura
/cumpleanera/regalos
/cumpleanera/recuerdos

/admin
/admin/actividades
/admin/regalos
/admin/recuerdos
/admin/configuracion
```

No es obligatorio implementar una ruta independiente por cada pantalla si existe una alternativa de navegación más sencilla.

## Acceso directo

El código QR impreso en la tarjeta física deberá dirigir a:

```text
https://DOMINIO-DE-PRODUCCION/cumpleanera
```

El administrador accederá directamente mediante:

```text
https://DOMINIO-DE-PRODUCCION/admin
```

No inventar un dominio definitivo antes del despliegue real.

## Sin autenticación

No implementar:

- Inicio de sesión.
- Registro de usuarios.
- Contraseñas.
- PIN.
- Invitaciones.
- Tokens de acceso personalizados.
- Roles de seguridad asociados a usuarios.
- Sesiones de autenticación.

La separación entre las dos interfaces será exclusivamente funcional y visual.

La interfaz de la cumpleañera no debe mostrar enlaces ni botones que conduzcan al panel administrativo.

Se acepta expresamente que cualquier persona que conozca las rutas o los endpoints públicos podría consultar o modificar la información.

No presentar esta separación como un mecanismo real de seguridad.

---

# 7. DISEÑO VISUAL Y EXPERIENCIA DE USUARIO

## 7.1. Identidad visual

El nombre oficial de la aplicación será:

**Un día para ti**

Subtítulo sugerido:

**Una aventura de cumpleaños para Yani.**

Fecha visible en la portada:

**05 · 12 · 2026**

El diseño debe transmitir:

- Romanticismo.
- Calidez.
- Alegría.
- Sorpresa.
- Diversión.
- Elegancia.
- Cercanía.
- Personalización.

Evita una apariencia excesivamente infantil, interfaces empresariales o diseños genéricos de dashboards en el modo cumpleañera.

## 7.2. Paleta de colores

Utiliza como referencia:

| Color | Código | Propósito |
|---|---|---|
| Crema | #FAF4EC | Fondo principal |
| Rosa pastel | #EBCBD2 | Elementos decorativos |
| Verde salvia | #B8C4AD | Estados completados |
| Rosa viejo | #B97D8A | Elementos principales |
| Ciruela | #69474E | Títulos y textos destacados |
| Blanco cálido | #FFFBF7 | Tarjetas |
| Dorado suave | #D6B77C | Detalles especiales |

Puedes incorporar tonalidades complementarias manteniendo la coherencia visual.

Garantiza suficiente contraste para textos, botones y estados.

## 7.3. Tipografía

Combina una tipografía serif elegante con una tipografía sans serif moderna.

Referencias:

- Playfair Display o Cormorant Garamond para títulos.
- Inter, Lato o DM Sans para textos y botones.

Preferir recursos tipográficos locales y fuentes de respaldo para evitar problemas de carga.

## 7.4. Elementos gráficos

Incorporar:

- Ilustraciones florales.
- Corazones discretos.
- Estrellas y destellos.
- Sobres.
- Cartas.
- Cajas de regalo.
- Tarjetas misteriosas.
- Caminos de aventura.
- Barras de progreso.
- Fotografías estilo Polaroid.
- Elementos decorativos delicados.
- Animaciones de celebración.
- Ilustraciones específicas para cada actividad.

Utilizar ilustraciones SVG originales, iconos y recursos gráficos locales cuando no existan fotografías definitivas.

No depender de enlaces externos de imágenes.

No generar fotografías falsas de la pareja.

## 7.5. Animaciones

Implementar animaciones en:

- Pantalla de bienvenida.
- Transiciones entre capítulos.
- Revelación de actividades.
- Giro de cartas misteriosas.
- Desbloqueo de regalos.
- Apertura de cajas.
- Uso de comodines.
- Finalización de capítulos.
- Celebración final.
- Aparición de fotografías en la galería.

Las animaciones deben ser suaves, breves y no bloquear innecesariamente la navegación.

Respetar `prefers-reduced-motion`.

No reproducir música automáticamente.

## 7.6. Mobile-first

La aplicación será utilizada principalmente desde teléfonos móviles.

Considerar:

- Pantallas desde 320 píxeles de ancho.
- Controles táctiles de tamaño adecuado.
- Navegación con una mano.
- Safe areas de iOS.
- Safari en iPhone.
- Chrome en Android.
- Navegación inferior.
- Textos legibles.
- Ausencia de desplazamiento horizontal accidental.
- Estados de carga.
- Mensajes de error comprensibles.
- Prevención de pulsaciones duplicadas.

En escritorio, mantener una experiencia visual atractiva y coherente.

El panel administrativo también debe ser completamente funcional desde un teléfono móvil.

---

# 8. PLANEACIÓN REAL DEL CUMPLEAÑOS

La planeación del evento es la siguiente:

| Horario | Actividad |
|---|---|
| 08:30 | Recoger a Yani, entregar flores y tarjeta con QR |
| 09:00 | Desayuno preparado por mí |
| 10:15 | Primera actividad en casa |
| 11:00 | Segunda actividad en casa |
| 11:30 | Tercera actividad en casa |
| 12:00 | Salida a Cuernavaca y actividad exterior |
| 15:00 | Comida |
| 16:30 | Postre |
| 17:30 | Regreso a casa de Yani y celebración familiar |

Los horarios son referencias para el organizador.

No implementar desbloqueos automáticos basados en la hora.

Las actividades deben desbloquearse según el progreso real de la aventura.

Las tres actividades en casa serán obligatorias, pero su orden podrá cambiar.

La actividad exterior se elegirá entre cinco alternativas y únicamente se realizará una.

La comida se seleccionará entre cinco alternativas.

El desayuno, el postre y el regalo final son sorpresas fijas.

---

# 9. ESTRUCTURA DE CAPÍTULOS

La experiencia estará dividida en siete capítulos.

| Número | Nombre | Tipo |
|---|---|---|
| 1 | El inicio de nuestra aventura | WELCOME |
| 2 | Una mañana hecha con amor | FIXED |
| 3 | Nuestro pequeño mundo | FREE_ORDER |
| 4 | Dejémoslo al destino | RANDOM |
| 5 | El antojo del día | CHOICE |
| 6 | Un dulce momento | FIXED |
| 7 | El final de un día especial | FINAL |

Implementar componentes reutilizables para los diferentes tipos de capítulos.

Los capítulos posteriores permanecerán bloqueados hasta que se completen los anteriores, salvo que el administrador realice una modificación excepcional.

Los nombres de los capítulos futuros pueden sustituirse por nombres genéricos para preservar el factor sorpresa.

No mostrar anticipadamente los nombres reales de regalos ni los detalles de las actividades pendientes.

---

# 10. CAPÍTULO 1 — EL INICIO DE NUESTRA AVENTURA

**Horario de referencia:** 08:30.

## Contexto

Recogeré a Yani en su casa y le entregaré:

- Un ramo de flores.
- Una tarjeta personalizada.
- Un código QR para acceder a la aplicación.

Estos elementos constituyen el primer regalo del cumpleaños.

## Pantalla de bienvenida

Diseñar una pantalla especial que contenga:

- Nombre de la aplicación.
- Fecha del cumpleaños.
- Ilustración romántica configurable.
- Fotografía personal opcional.
- Felicitación personalizada.
- Mensaje introductorio.
- Botón principal para comenzar.

## Mensaje sugerido

«¡Feliz cumpleaños, Yani!

Hoy preparé algo diferente para ti.

Un día lleno de aventuras, pequeñas sorpresas, regalos y momentos que quiero compartir contigo.

Algunas cosas las decidirás tú, otras las dejaremos en manos del destino. Pero todas están preparadas con mucho amor.

Hoy es un día para ti.»

## Botón principal

«Comenzar nuestra aventura».

## Flujo funcional

1. Consultar el estado de la aventura en Supabase.
2. Si la aventura todavía no ha comenzado, mostrar la bienvenida.
3. Al pulsar el botón, registrar el inicio de la aventura.
4. Mostrar una animación de celebración.
5. Registrar el primer regalo: ramo y tarjeta.
6. Completar el capítulo de bienvenida.
7. Ofrecer la opción de guardar una fotografía.
8. Mostrar el mapa de la aventura.
9. Desbloquear el capítulo del desayuno.
10. Sincronizar el progreso con el panel administrativo.

Si la aventura ya comenzó, ofrecer la opción de continuar desde el estado actual.

No reiniciar automáticamente la experiencia al abrir la aplicación desde otro navegador.

---

# 11. CAPÍTULO 2 — UNA MAÑANA HECHA CON AMOR

**Horario de referencia:** 09:00.

## Actividad fija

Desayuno en mi casa: chilaquiles preparados por mí.

No existen opciones alternativas.

No simular una selección entre actividades inexistentes.

## Pantalla inicial

Mostrar una tarjeta misteriosa con una ilustración relacionada con el desayuno.

Mensaje:

«La primera aventura de hoy comienza con algo delicioso, preparado especialmente para ti.»

Botón:

«Descubrir mi desayuno».

## Revelación

Título:

**¡Chilaquiles hechos por mí!**

Mensaje:

«Hoy tienes un chef privado. No prometo una estrella Michelin, pero sí mucho amor en cada bocado.»

Mostrar una fotografía o ilustración configurable.

## Flujo funcional

1. Revelar el desayuno mediante una animación.
2. Registrar la actividad como revelada y en curso.
3. Mostrar el botón «Hemos terminado el desayuno».
4. Al completar la actividad, ofrecer la captura de fotografías.
5. Permitir omitir las fotografías.
6. Completar el capítulo.
7. Desbloquear las actividades en casa.
8. Sincronizar todos los cambios con Supabase.

---

# 12. CAPÍTULO 3 — NUESTRO PEQUEÑO MUNDO

**Horario de referencia:** 10:15 a 12:00.

Este capítulo contiene tres actividades que realizaremos en mi casa.

Las tres deben realizarse obligatoriamente, pero Yani podrá elegir libremente su orden.

Cada actividad tiene un regalo físico asociado.

## 12.1. Actividad A — Ping pong

**ID:** `ping-pong`

**Nombre misterioso:** Una pequeña competencia.

**Pista:** Reflejos, velocidad y un poco de rivalidad.

**Actividad revelada:** Partida de ping pong.

**Duración estimada:** 45 minutos.

**Regalo asociado:** Juego de mesa.

### Mensaje de revelación

«Vamos a descubrir quién domina la mesa. Aunque hoy quizá tenga que dejarte ganar.»

### Mensaje del regalo

«Para que sigamos teniendo tardes de juegos, competencia y muchas risas juntos.»

## 12.2. Actividad B — Masaje

**ID:** `massage`

**Nombre misterioso:** Un momento para ti.

**Pista:** Relájate y deja que yo me encargue del resto.

**Actividad revelada:** Masaje relajante preparado por mí.

**Duración estimada:** 30 minutos.

**Regalo asociado:** Crocs.

### Mensaje de revelación

«Es momento de olvidarte de todo, relajarte y dejar que te consienta un poquito.»

### Mensaje del regalo

«Porque después de tantos días de trabajo, tus pies también merecen que los consientan.»

## 12.3. Actividad C — Mario Kart

**ID:** `mario-kart`

**Nombre misterioso:** Una batalla legendaria.

**Pista:** Caparazones, velocidad y muchas risas.

**Actividad revelada:** Batalla de Mario Kart.

**Duración estimada:** 30 minutos.

**Regalo asociado:** Llavero de Mario Bros.

### Mensaje de revelación

«Prepárate para una batalla de velocidad. Que gane el mejor, aunque seas la cumpleañera.»

### Mensaje del regalo

«Un pequeño recuerdo de nuestras aventuras y de todas las carreras que todavía nos quedan por jugar.»

## 12.4. Flujo funcional

1. Mostrar las tres actividades disponibles.
2. Presentarlas mediante tarjetas con nombres misteriosos e ilustraciones.
3. Permitir seleccionar cualquiera de las actividades pendientes.
4. Solicitar confirmación.
5. Revelar la actividad seleccionada.
6. Mostrar su descripción.
7. Indicar que existe una recompensa esperando.
8. Registrar la actividad como en curso.
9. Mantener visible la actividad actual mientras se realiza.
10. Permitir indicar que terminó.
11. Desbloquear exclusivamente su regalo asociado.
12. Mostrar una animación de apertura de regalo.
13. Invitar a recibir físicamente el regalo.
14. Registrar la recepción.
15. Mostrar el mensaje personalizado del regalo.
16. Ofrecer la captura de fotografías.
17. Regresar a las actividades pendientes.
18. Repetir hasta completar las tres actividades.
19. Celebrar la finalización del capítulo.
20. Desbloquear la aventura exterior.

## 12.5. Reglas de negocio

- Solo puede existir una actividad en curso a la vez.
- Las actividades completadas no pueden repetirse mediante el flujo normal.
- El regalo depende de la actividad y no del orden.
- No revelar regalos antes de completar su actividad.
- No desbloquear regalos duplicados.
- No condicionar el regalo a ganar la partida.
- No completar el capítulo hasta finalizar las tres actividades.
- Registrar el orden real en que se realizaron.
- Guardar el progreso después de cada transición.
- Sincronizar el progreso con el administrador.

Mostrar indicadores como:

«2 de 3 aventuras completadas».

«Has conseguido 2 de 3 regalos».

---

# 13. CAPÍTULO 4 — DEJÉMOSLO AL DESTINO

**Horario de referencia:** 12:00.

## Contexto

Saldremos de mi casa para realizar una actividad en Cuernavaca.

Existen cinco alternativas posibles, pero únicamente realizaremos una.

La selección debe tener un componente importante de azar, misterio y sorpresa.

## 13.1. Actividades disponibles

| ID | Actividad | Pista |
|---|---|---|
| bowling | Boliche | Una aventura donde la puntería será tu mejor aliada. |
| go-karts | Go karts | Un poco de adrenalina y mucha velocidad. |
| park-bike | Parque y paseo en bicicletas | Aire fresco, naturaleza y movimiento. |
| mini-golf | 100% Natural y minigolf | Una pequeña competencia donde la precisión importa. |
| board-games | Yellow Rabbit y juegos de mesa | Un lugar para pensar, jugar y reír juntos. |

Cada actividad deberá disponer de una descripción, una ilustración configurable y campos opcionales para:

- Nombre del establecimiento.
- Dirección.
- Enlace a Google Maps.
- Duración estimada.
- Observaciones del organizador.

No inventar ubicaciones, horarios, precios ni disponibilidad de establecimientos.

## 13.2. Mecánica de cartas misteriosas

Implementar un conjunto de cartas misteriosas que representen las actividades disponibles.

Las cartas deben:

- Tener una apariencia visual atractiva.
- Mostrar elementos decorativos.
- Incorporar un signo de interrogación o símbolo misterioso.
- Poder incluir una pista breve.
- Ocultar inicialmente el nombre de la actividad.
- Tener una animación de giro al revelarse.

El nivel de misterio deberá ser configurable.

Puede permitirse mostrar pistas desde el inicio o únicamente después de revelar una carta.

Utilizar un algoritmo de mezcla adecuado, como Fisher-Yates, o una alternativa equivalente.

La asignación aleatoria debe generarse una sola vez por instancia del capítulo y almacenarse en Supabase.

No generar una nueva distribución al recargar el navegador o abrir otro dispositivo.

## 13.3. Sistema de comodines

Yani tendrá dos comodines disponibles inicialmente.

Reglas:

- La primera carta puede revelarse gratuitamente.
- Cada nueva carta revelada consume un comodín adicional.
- El consumo debe ocurrir únicamente al revelar una nueva opción.
- Cancelar antes de revelar otra carta no consume comodines.
- Se pueden descubrir hasta tres actividades distintas con los comodines iniciales.
- Las actividades no deben repetirse.
- Puede elegir cualquiera de las actividades previamente descubiertas.
- Volver a una opción descubierta no consume comodines.
- No puede haber comodines negativos.
- Los comodines exteriores son independientes del comodín gastronómico.
- Los comodines sobrantes no se transfieren automáticamente.
- El administrador puede otorgar comodines adicionales.
- La elección definitiva bloquea las selecciones posteriores del flujo normal.

## 13.4. Mensaje introductorio

«Cinco posibles aventuras, un destino por descubrir.

Hoy dejaremos que la suerte decida qué nos espera.

Y como eres la cumpleañera, tienes dos oportunidades adicionales por si el destino no te convence.»

Adaptar dinámicamente el número de actividades disponibles cuando el administrador haya deshabilitado alguna.

## 13.5. Flujo funcional

1. Mostrar una introducción narrativa.
2. Consultar las actividades habilitadas.
3. Crear o recuperar la distribución de cartas.
4. Mostrar las cartas misteriosas.
5. Permitir seleccionar una carta.
6. Revelar la actividad mediante una animación.
7. Mostrar el nombre, descripción e ilustración.
8. Mostrar los comodines restantes.
9. Permitir aceptar el plan.
10. Permitir utilizar un comodín cuando esté disponible.
11. Permitir consultar las opciones previamente reveladas.
12. Confirmar la elección definitiva.
13. Registrar la actividad en curso.
14. Sincronizar inmediatamente la elección con el administrador.
15. Permitir completar la actividad.
16. Registrar fotografías opcionales.
17. Desbloquear el capítulo de la comida.

## 13.6. Disponibilidad y situaciones excepcionales

El administrador podrá deshabilitar actividades por motivos como:

- Lluvia.
- Establecimientos cerrados.
- Falta de disponibilidad.
- Retrasos.
- Problemas de traslado.
- Cambios de planes.

Una actividad deshabilitada no podrá revelarse ni confirmarse posteriormente.

Si se deshabilita una opción previamente revelada, deberá mostrarse como no disponible.

Si la opción deshabilitada era la actividad confirmada, no sustituirla automáticamente sin una decisión del administrador.

Permitir una nueva elección excepcional sin penalizar a Yani cuando el cambio se deba a un imprevisto.

Si solamente existe una actividad disponible, permitir seleccionarla sin gastar comodines.

Si no existen actividades disponibles, mostrar un estado recuperable mediante el administrador.

---

# 14. CAPÍTULO 5 — EL ANTOJO DEL DÍA

**Horario de referencia:** 15:00.

## Contexto

Yani podrá elegir qué tipo de comida se le antoja.

A diferencia del capítulo anterior, este capítulo no estará basado principalmente en el azar.

Debe permitirle decidir de acuerdo con sus preferencias.

## 14.1. Opciones disponibles

| ID | Comida | Nombre creativo | Pista |
|---|---|---|---|
| pizza | Pizza | Una rebanada de felicidad | Queso, masa y algo delicioso. |
| sushi | Sushi | Un pequeño viaje a Japón | Pequeños bocados de felicidad. |
| kfc | KFC | Algo crujiente | Una deliciosa combinación de pollo y sabor. |
| carls-jr | Carl's Jr. | Un gran antojo | Una hamburguesa para disfrutar. |
| wings | Alitas | Un toque de sabor | Muchas salsas y mucho sabor. |

## 14.2. Diseño

Mostrar tarjetas gastronómicas con:

- Fotografía o ilustración.
- Nombre creativo.
- Pista.
- Animación de selección.
- Indicador de opción elegida.

Las pistas pueden ser suficientemente claras para identificar el tipo de comida.

Cada opción podrá tener campos configurables para especificar un restaurante y su ubicación.

## 14.3. Comodín gastronómico

Existirá un comodín independiente para este capítulo.

Reglas:

- La primera selección es gratuita.
- Después de revelar su elección, Yani puede cambiar de opción una vez.
- El comodín se consume al confirmar una nueva selección diferente.
- Cancelar el cambio no consume el comodín.
- Seleccionar nuevamente la misma opción no consume un comodín.
- La elección definitiva queda bloqueada.
- El administrador puede modificarla excepcionalmente.
- El administrador puede otorgar comodines adicionales.

## 14.4. Mensaje introductorio

«Después de tantas aventuras, es momento de recuperar energías.

Hoy tú decides qué se nos antoja comer.»

## 14.5. Flujo funcional

1. Mostrar las opciones habilitadas.
2. Permitir seleccionar una.
3. Revelar el tipo de comida.
4. Mostrar sus detalles.
5. Permitir aceptar o utilizar el comodín.
6. Confirmar definitivamente la elección.
7. Sincronizar la decisión con el administrador.
8. Mostrar la comida en curso.
9. Permitir completar la actividad.
10. Ofrecer guardar fotografías.
11. Desbloquear el capítulo del postre.

---

# 15. CAPÍTULO 6 — UN DULCE MOMENTO

**Horario de referencia:** 16:30.

## Actividad fija

Ir por un helado a Pastelería La Esperanza.

Este capítulo debe reutilizar la mecánica de revelación fija del desayuno.

## Mensaje introductorio

«Siempre hay espacio para algo dulce, especialmente cuando estamos celebrando a alguien tan especial.»

## Botón

«Descubrir mi postre».

## Revelación

Título:

**¡Vamos por un helado!**

Descripción:

«Una pequeña pausa para disfrutar algo dulce juntos en Pastelería La Esperanza.»

Mostrar una imagen o ilustración relacionada.

Permitir indicar que terminó la actividad, guardar fotografías y continuar al capítulo final.

---

# 16. CAPÍTULO 7 — EL FINAL DE UN DÍA ESPECIAL

**Horario de referencia:** 17:30.

## Contexto

Regresaremos a casa de Yani para continuar la celebración con su familia.

En ese momento le entregaré el regalo final:

- Una carta escrita por mí.
- Una pintura hecha por mí especialmente para ella.

Ambos elementos constituyen el quinto regalo.

Este capítulo debe ser el más emotivo de la aplicación.

Reducir los elementos de gamificación y priorizar una presentación íntima y romántica.

## Diseño

Utilizar:

- Ilustraciones de sobres.
- Cartas.
- Flores.
- Corazones.
- Elementos relacionados con la pintura.
- Transiciones suaves.
- Una animación de apertura de carta o regalo.

## Mensaje introductorio

«Hoy jugamos, reímos, comimos, vivimos pequeñas aventuras y creamos nuevos recuerdos.

Pero, de todas las cosas que hicimos, mi favorita fue poder compartir este día contigo.

Antes de terminar nuestra aventura, todavía quiero entregarte algo que hice con mis propias manos, pensando especialmente en ti.»

## Botón

«Descubrir mi última sorpresa».

## Flujo funcional

1. Mostrar una animación especial.
2. Indicar que existe un regalo físico esperando.
3. Permitir que reciba su carta y pintura.
4. Registrar la recepción del último regalo.
5. Permitir guardar fotografías.
6. Completar el último capítulo.
7. Registrar la finalización de la aventura.
8. Mostrar una celebración final.
9. Presentar el resumen de actividades realizadas.
10. Mostrar la colección completa de regalos.
11. Habilitar la experiencia final del álbum de recuerdos.

No mostrar anticipadamente la pintura ni el contenido de la carta.

## Mensaje final

«Espero que hayas disfrutado cada pequeño momento de este día tanto como yo disfruté prepararlo para ti.

Gracias por compartir conmigo tus risas, tus aventuras y otro año de tu vida.

Feliz cumpleaños, mi amor.

Este fue un día para ti.»

Después de finalizar la aventura, la aplicación deberá permanecer accesible para consultar y agregar recuerdos.

---

# 17. MAPA DE LA AVENTURA

Implementar una pantalla principal que represente el recorrido narrativo del cumpleaños.

Mostrar los siete capítulos mediante un camino vertical o una línea de progreso visual.

Cada capítulo tendrá un estado:

- Bloqueado.
- Disponible.
- En curso.
- Completado.
- Omitido excepcionalmente por el administrador.

## Capítulos bloqueados

Mostrar:

- Número de capítulo.
- Nombre genérico o misterioso.
- Icono de candado.
- Apariencia visual atenuada.

No mostrar actividades específicas, nombres de regalos ni información que arruine las sorpresas.

## Capítulo actual

Destacar mediante:

- Color principal.
- Indicador visual.
- Animación discreta.
- Botón para continuar.
- Descripción breve.

## Capítulos completados

Mostrar:

- Nombre.
- Icono de confirmación.
- Actividades realizadas.
- Regalos obtenidos.
- Recuerdos asociados.

## Indicadores generales

Incluir:

- Barra de progreso.
- Capítulos completados.
- Regalos recibidos.
- Actividad actual.
- Estado de conexión discreto.

## Navegación principal

La experiencia de la cumpleañera tendrá tres secciones principales:

1. Aventura.
2. Regalos.
3. Recuerdos.

Utilizar preferentemente navegación inferior.

Al cambiar de sección y regresar, recuperar exactamente la actividad y estado actual.

Después de finalizar el cumpleaños, destacar el álbum y el resumen de recuerdos en lugar de mostrar únicamente el mapa completado.

---

# 18. SISTEMA DE REGALOS

Implementar una colección digital de cinco regalos físicos.

| ID | Regalo | Condición |
|---|---|---|
| flowers | Ramo y tarjeta | Comenzar la aventura |
| board-game | Juego de mesa | Completar ping pong |
| crocs | Crocs | Completar masaje |
| mario-keychain | Llavero de Mario Bros. | Completar Mario Kart |
| final-gift | Carta y pintura | Completar la entrega final |

## Estados

- `LOCKED`
- `UNLOCKED`
- `RECEIVED`

## Regalos bloqueados

Mostrar:

- Caja cerrada.
- Icono de candado.
- Número o identificación genérica.

Ocultar:

- Nombre real.
- Fotografía identificable.
- Descripción.
- Actividad asociada cuando revele la sorpresa.

## Regalos desbloqueados

Mostrar una animación de apertura.

Invitar a la usuaria a recibir físicamente su regalo.

Preferentemente, revelar su nombre después de que confirme haberlo recibido.

Registrar el estado de recepción.

## Colección de regalos

Cada regalo recibido mostrará:

- Nombre.
- Imagen configurable.
- Mensaje personalizado.
- Actividad asociada.
- Fecha y hora de recepción.
- Orden real de entrega.

Los tres regalos intermedios deben numerarse de acuerdo con el orden en que Yani complete sus actividades en casa.

No utilizar regalos como monedas ni recompensas intercambiables.

No desbloquear un mismo regalo varias veces.

El administrador podrá corregir excepcionalmente el estado de un regalo.

Todos los cambios deberán sincronizarse.

---

# 19. SISTEMA DE FOTOGRAFÍAS Y RECUERDOS

Esta funcionalidad es esencial.

Ambos dispositivos deben poder agregar fotografías a un mismo álbum compartido.

Las fotografías tomadas desde mi celular deberán aparecer en la aplicación de Yani y viceversa.

## 19.1. Captura de fotografías

Al finalizar una actividad, ofrecer:

- Tomar una fotografía con la cámara.
- Seleccionar fotografías desde la galería.
- Seleccionar múltiples fotografías.
- Omitir el paso.

También permitir agregar fotografías desde la sección de recuerdos en cualquier momento.

Utilizar mecanismos compatibles con Safari de iOS y Chrome de Android.

No solicitar permisos de cámara automáticamente.

## 19.2. Procesamiento de imágenes

Antes de subir una fotografía:

1. Validar el archivo.
2. Verificar que corresponda a un formato de imagen admitido.
3. Procesar correctamente su orientación.
4. Comprimirla cuando sea apropiado.
5. Redimensionarla.
6. Generar un identificador único.
7. Mostrar una vista previa.
8. Iniciar la subida.

Utilizar como referencia una resolución máxima aproximada de 1920 píxeles en el lado más largo.

Procurar tamaños de aproximadamente 500 KB a 1 MB por fotografía cuando sea viable, conservando buena calidad visual.

Gestionar adecuadamente formatos de imagen no compatibles, incluyendo casos en los que el navegador no pueda procesar fotografías HEIC.

No afirmar compatibilidad con formatos que no se hayan implementado o probado.

## 19.3. Supabase Storage

Crear un bucket llamado:

`birthday-memories`

Utilizar una estructura similar a:

```text
birthday-memories/
└── {adventureId}/
    ├── welcome/
    ├── breakfast/
    ├── ping-pong/
    ├── massage/
    ├── mario-kart/
    ├── outdoor/
    ├── lunch/
    ├── dessert/
    ├── final/
    └── general/
```

Los archivos deberán utilizar nombres únicos, preferentemente UUID.

Ejemplo:

```text
{adventureId}/ping-pong/{memoryId}.jpg
```

No utilizar nombres de archivo susceptibles de colisiones.

No guardar las imágenes como Base64 en PostgreSQL ni en LocalStorage.

PostgreSQL guardará únicamente los metadatos y la ruta del archivo.

## 19.4. Metadatos

Cada fotografía tendrá:

- Identificador.
- Identificador de aventura.
- Identificador de capítulo.
- Identificador de actividad, cuando corresponda.
- Ruta en Storage.
- Nombre original opcional.
- Tipo MIME.
- Tamaño.
- Dimensiones, si están disponibles.
- Descripción opcional.
- Fecha de incorporación.
- Fecha de captura, si está disponible.
- Origen: `participant` o `admin`.
- Estado de procesamiento cuando sea necesario.

El origen será únicamente informativo.

## 19.5. Subida y sincronización

Flujo:

1. Seleccionar o tomar fotografías.
2. Procesar los archivos.
3. Subirlos a Supabase Storage.
4. Registrar los metadatos en PostgreSQL.
5. Notificar la incorporación mediante Realtime.
6. Actualizar el álbum en ambos dispositivos.

Mostrar:

- Estado de subida.
- Indicadores de progreso.
- Confirmación.
- Errores.
- Reintentos.

Si se sube un archivo pero falla el registro de metadatos, implementar una estrategia de recuperación o limpieza para evitar archivos huérfanos.

Los reintentos no deben crear fotografías duplicadas.

## 19.6. Fotografías sin conexión

Si no existe conexión:

- Guardar temporalmente la fotografía como Blob en IndexedDB.
- Conservar su identificador y metadatos.
- Mostrarla como pendiente de sincronización.
- Reintentar la subida al recuperar la conexión y mientras la aplicación esté activa.
- Evitar duplicaciones.

No depender de Background Sync como único mecanismo de reintento, debido a diferencias de compatibilidad entre navegadores.

## 19.7. Álbum de recuerdos

Diseñar una galería romántica que incluya:

- Fotografías estilo Polaroid.
- Agrupación por capítulo o actividad.
- Orden cronológico.
- Títulos personalizados.
- Fecha del cumpleaños.
- Visualización ampliada.
- Descripciones opcionales.
- Posibilidad de agregar imágenes después de terminar el evento.
- Indicador de fotografías pendientes.
- Descarga individual.
- Eliminación con confirmación desde el administrador.

Mostrar estados vacíos atractivos cuando todavía no existan recuerdos.

No utilizar fotografías de stock como si fueran recuerdos reales del cumpleaños.

## 19.8. Álbum final

Al completar la aventura, presentar una pantalla especial:

**Los recuerdos de nuestro día.**

Mostrar:

- Resumen de actividades realizadas.
- Fotografías del cumpleaños.
- Colección de regalos.
- Fecha.
- Mensaje final.

Utilizar únicamente fotografías realmente incorporadas por nosotros.

## 19.9. Exportación

Implementar:

- Descarga individual de fotografías.
- Descarga del álbum completo mediante ZIP.
- Exportación de metadatos y progreso en JSON.

Como mejora opcional, generar un collage descargable en PNG con fotografías seleccionadas y el título «Un día para ti».

La generación del collage no debe comprometer las funcionalidades esenciales.

---

# 20. PANEL DEL ADMINISTRADOR

La ruta `/admin` debe proporcionar una interfaz independiente para controlar la aventura desde mi celular o computadora.

No requerirá autenticación ni PIN.

Su diseño puede ser más funcional y compacto que el de la cumpleañera, pero debe mantener cierta coherencia visual con la aplicación.

## 20.1. Dashboard principal

Mostrar:

- Estado de conexión.
- Estado de sincronización.
- Capítulo actual.
- Actividad en curso.
- Capítulos completados.
- Progreso general.
- Regalos recibidos.
- Comodines exteriores.
- Comodines gastronómicos.
- Número de fotografías.
- Última actualización.
- Acciones recientes.

## 20.2. Itinerario completo

Mostrar toda la planeación del cumpleaños.

Incluir:

- Horarios originales.
- Actividades disponibles.
- Actividades completadas.
- Actividades pendientes.
- Actividad exterior seleccionada.
- Comida seleccionada.
- Regalos asociados.
- Observaciones configurables.

El administrador puede consultar todas las sorpresas desde el inicio.

## 20.3. Administración de actividades

Permitir:

- Habilitar actividades exteriores.
- Deshabilitar actividades exteriores.
- Habilitar opciones gastronómicas.
- Deshabilitar opciones gastronómicas.
- Modificar la elección actual.
- Cambiar una elección confirmada.
- Completar actividades manualmente.
- Omitir una actividad excepcionalmente.
- Desbloquear un capítulo.
- Corregir el capítulo actual.

Mostrar confirmaciones cuando la acción pueda modificar una elección ya realizada.

Las modificaciones deben conservar la consistencia del estado general.

## 20.4. Administración de comodines

Permitir:

- Consultar comodines disponibles.
- Consultar comodines utilizados.
- Otorgar comodines exteriores adicionales.
- Otorgar comodines gastronómicos adicionales.
- Corregir cantidades cuando sea necesario.

Todos los cambios deben reflejarse en tiempo real en la aplicación de Yani.

## 20.5. Administración de regalos

Permitir:

- Consultar los cinco regalos.
- Consultar sus estados.
- Desbloquear manualmente un regalo.
- Registrar su recepción.
- Corregir su estado.
- Consultar el orden de entrega.

Evitar regalos duplicados.

## 20.6. Administración de fotografías

Permitir:

- Tomar fotografías.
- Seleccionar fotografías.
- Asociarlas a la actividad actual.
- Elegir manualmente el capítulo correspondiente.
- Consultar todas las fotografías.
- Agregar descripciones.
- Descargar imágenes.
- Descargar el álbum completo.
- Eliminar fotografías con confirmación.

## 20.7. Reinicio y preparación

Implementar acciones independientes para:

### Reiniciar progreso

- Restablecer capítulos.
- Restablecer actividades.
- Restablecer selecciones.
- Restablecer comodines.
- Restablecer regalos.
- Conservar las fotografías.

### Reinicio completo

- Restablecer todo el progreso.
- Eliminar las fotografías.
- Limpiar metadatos correspondientes.
- Limpiar operaciones pendientes cuando corresponda.

Solicitar una confirmación explícita antes de ejecutar cualquiera de estas acciones.

Para el reinicio completo, requerir una confirmación adicional que deje claro que se eliminarán fotografías.

No colocar acciones destructivas cerca de controles de uso frecuente.

## 20.8. Modo de pruebas

Permitir preparar y validar la experiencia antes del cumpleaños.

El modo de pruebas debe utilizar preferentemente un proyecto Supabase separado o una aventura de prueba claramente diferenciada.

No permitir que las pruebas sobrescriban accidentalmente la aventura real.

Documentar cómo preparar el estado definitivo antes del cumpleaños.

## 20.9. Historial de acciones

Mostrar un registro cronológico que permita consultar eventos relevantes como:

- Inicio de la aventura.
- Actividad seleccionada.
- Actividad completada.
- Carta revelada.
- Comodín utilizado.
- Regalo recibido.
- Fotografía agregada.
- Modificación administrativa.
- Reinicio.

El historial será informativo y no una auditoría de seguridad, debido a la ausencia de autenticación.

---

# 21. MODELO DE BASE DE DATOS

Utilizar PostgreSQL mediante Supabase.

Implementar como mínimo las siguientes tablas.

## 21.1. Tabla `adventures`

Representa la aventura general.

Campos sugeridos:

| Campo | Tipo |
|---|---|
| id | UUID, PK |
| title | TEXT |
| recipient | TEXT |
| event_date | DATE |
| created_at | TIMESTAMPTZ |
| updated_at | TIMESTAMPTZ |

Existirá una aventura principal configurada mediante su identificador.

## 21.2. Tabla `adventure_state`

Representa el estado dinámico compartido.

Campos:

| Campo | Tipo |
|---|---|
| adventure_id | UUID, PK, FK |
| state | JSONB |
| version | INTEGER |
| updated_at | TIMESTAMPTZ |

Utilizar JSONB para simplificar la gestión del estado dinámico de una aventura pequeña.

El estado deberá estar tipado y validado.

La versión será utilizada para controlar modificaciones simultáneas.

## 21.3. Tabla `memories`

Representa las fotografías almacenadas.

Campos sugeridos:

| Campo | Tipo |
|---|---|
| id | UUID, PK |
| adventure_id | UUID, FK |
| chapter_id | TEXT |
| activity_id | TEXT, nullable |
| storage_path | TEXT |
| original_filename | TEXT, nullable |
| mime_type | TEXT |
| file_size | INTEGER |
| width | INTEGER, nullable |
| height | INTEGER, nullable |
| description | TEXT, nullable |
| uploaded_from | TEXT |
| captured_at | TIMESTAMPTZ, nullable |
| created_at | TIMESTAMPTZ |

Agregar restricciones e índices apropiados.

Evitar rutas de almacenamiento duplicadas.

## 21.4. Tabla `adventure_events`

Representa el historial de acciones.

Campos sugeridos:

| Campo | Tipo |
|---|---|
| id | UUID, PK |
| adventure_id | UUID, FK |
| action_id | UUID |
| event_type | TEXT |
| payload | JSONB |
| source | TEXT |
| state_version | INTEGER, nullable |
| created_at | TIMESTAMPTZ |

Utilizar `action_id` u otro mecanismo equivalente para garantizar idempotencia.

## Consideraciones

- No crear tablas de usuarios.
- No crear tablas de perfiles.
- No crear tablas de miembros.
- No crear tablas de sesiones.
- No crear roles de autenticación personalizados.
- Utilizar timestamps generados por el servidor cuando corresponda.
- Implementar claves foráneas.
- Implementar índices necesarios.
- Implementar restricciones de integridad.
- Documentar cualquier modificación al esquema sugerido.

---

# 22. MODELO DE ESTADO DE LA AVENTURA

Definir interfaces de TypeScript para representar todo el dominio.

Como mínimo:

- `Adventure`
- `AdventureState`
- `Chapter`
- `ChapterType`
- `ChapterStatus`
- `Activity`
- `ActivityStatus`
- `Gift`
- `GiftStatus`
- `WildcardState`
- `RandomDeckState`
- `Memory`
- `AdventureEvent`
- `AdventureAction`
- `OrganizerSettings`
- `SyncStatus`

Separar los datos estáticos del progreso dinámico.

## Datos estáticos

Contienen:

- Nombres.
- Pistas.
- Descripciones.
- Mensajes.
- Duraciones.
- Ilustraciones.
- Actividades.
- Regalos.
- Horarios de referencia.
- Configuración inicial.

## Datos dinámicos

Contienen:

- Estado de inicio.
- Capítulo actual.
- Capítulos completados.
- Actividades en curso.
- Actividades completadas.
- Actividades omitidas.
- Orden real de actividades.
- Elecciones.
- Cartas aleatorias.
- Cartas reveladas.
- Comodines.
- Regalos.
- Modificaciones administrativas.
- Disponibilidad.
- Estado final.

## Ejemplo orientativo

```json
{
  "schemaVersion": 1,
  "started": false,
  "finished": false,
  "startedAt": null,
  "finishedAt": null,
  "currentChapterId": "welcome",
  "completedChapters": [],
  "skippedChapters": [],
  "currentActivityId": null,
  "activities": {},
  "homeActivities": {
    "current": null,
    "completed": [],
    "order": []
  },
  "outdoor": {
    "deck": [],
    "revealed": [],
    "selected": null,
    "confirmed": false,
    "wildcards": {
      "granted": 2,
      "used": 0
    }
  },
  "lunch": {
    "selected": null,
    "confirmed": false,
    "wildcards": {
      "granted": 1,
      "used": 0
    }
  },
  "gifts": {
    "flowers": "LOCKED",
    "board-game": "LOCKED",
    "crocs": "LOCKED",
    "mario-keychain": "LOCKED",
    "final-gift": "LOCKED"
  },
  "receivedGiftOrder": [],
  "disabledActivities": [],
  "disabledFoodOptions": []
}
```

El ejemplo es orientativo.

Puedes mejorar el modelo para evitar duplicación de información y estados inconsistentes.

Las fotografías deberán almacenarse y consultarse mediante su propia tabla, evitando concentrar sus metadatos dentro del JSONB.

---

# 23. REGLAS DE NEGOCIO Y TRANSICIONES

Implementar un sistema de transiciones explícitas y validaciones centralizadas.

Evitar distribuir las reglas de negocio de manera descontrolada entre componentes visuales.

## Estados de actividades

- `LOCKED`
- `AVAILABLE`
- `REVEALED`
- `CONFIRMED`
- `IN_PROGRESS`
- `COMPLETED`
- `SKIPPED`

## Acciones sugeridas

- `START_ADVENTURE`
- `REVEAL_FIXED_ACTIVITY`
- `SELECT_HOME_ACTIVITY`
- `CONFIRM_ACTIVITY`
- `COMPLETE_ACTIVITY`
- `REVEAL_RANDOM_CARD`
- `SELECT_REVEALED_OPTION`
- `CONFIRM_OUTDOOR_SELECTION`
- `SELECT_FOOD`
- `CHANGE_FOOD_SELECTION`
- `CONFIRM_FOOD_SELECTION`
- `UNLOCK_GIFT`
- `RECEIVE_GIFT`
- `COMPLETE_CHAPTER`
- `FINISH_ADVENTURE`
- `ADMIN_DISABLE_ACTIVITY`
- `ADMIN_ENABLE_ACTIVITY`
- `ADMIN_GRANT_WILDCARD`
- `ADMIN_OVERRIDE_SELECTION`
- `ADMIN_SKIP_ACTIVITY`
- `ADMIN_OVERRIDE_GIFT`
- `ADMIN_RESET_PROGRESS`

Los nombres pueden adaptarse a la implementación.

## Reglas generales

1. No permitir acceder a capítulos bloqueados mediante el flujo normal.
2. No completar actividades inexistentes.
3. No permitir más de una actividad activa simultáneamente.
4. No duplicar regalos.
5. No permitir comodines negativos.
6. No repetir actividades completadas.
7. Mantener las elecciones al recargar la página.
8. Mantener el mazo de cartas al recargar.
9. Evitar ejecuciones duplicadas.
10. No avanzar automáticamente por horario.
11. No depender de temporizadores para completar actividades.
12. Permitir omitir fotografías.
13. No perder el progreso al navegar.
14. Mantener ocultas las sorpresas futuras en la interfaz normal.
15. Recuperar una actividad en curso.
16. Conservar el álbum después de finalizar.
17. Validar cualquier respaldo importado.
18. Gestionar estados inválidos.
19. Mantener la consistencia de las modificaciones administrativas.
20. Evitar que acciones antiguas sobrescriban estados recientes.

Las validaciones críticas deberán ejecutarse también en PostgreSQL o mediante funciones RPC, no solamente en React.

---

# 24. OPERACIONES ATÓMICAS Y CONCURRENCIA

Ambos dispositivos podrán modificar la misma aventura.

Por lo tanto, es fundamental evitar condiciones de carrera.

Ejemplo:

Yani selecciona una actividad al mismo tiempo que el administrador le otorga un comodín adicional.

Ambas modificaciones deben conservarse sin que una sobrescriba incorrectamente a la otra.

## Estrategia recomendada

Implementar una función RPC centralizada o funciones RPC específicas que reciban:

- Identificador de aventura.
- Identificador único de acción.
- Tipo de acción.
- Payload.
- Versión esperada del estado.
- Origen informativo.

Dentro de una operación transaccional:

1. Consultar y bloquear el registro actual cuando corresponda.
2. Verificar si la acción ya fue ejecutada.
3. Validar el estado y la versión.
4. Validar la transición.
5. Aplicar los cambios necesarios.
6. Incrementar la versión.
7. Actualizar el estado.
8. Registrar el evento.
9. Devolver el estado actualizado.

Las operaciones importantes deben ser idempotentes.

Ante un conflicto de versión:

- Recuperar el estado más reciente.
- Determinar si la operación sigue siendo válida.
- Reintentar únicamente cuando sea seguro.
- Informar si la decisión debe confirmarse nuevamente.

No sobrescribir indiscriminadamente el JSONB completo utilizando una copia antigua del estado.

No confiar exclusivamente en las validaciones del frontend.

## Consideración sobre el origen

Los valores `admin` y `participant` no constituyen roles reales de seguridad.

Sin autenticación, el servidor no puede garantizar que una solicitud provenga efectivamente del administrador.

Utilizar estos valores únicamente para identificar el contexto funcional y registrar eventos.

---

# 25. SINCRONIZACIÓN EN TIEMPO REAL

Implementar Supabase Realtime.

## Suscripciones

Suscribirse como mínimo a cambios relevantes en:

- `adventure_state`
- `memories`

El administrador también podrá recibir actualizaciones del historial de eventos.

## Carga inicial

Al abrir la aplicación:

1. Validar la configuración.
2. Consultar el estado actual en Supabase.
3. Consultar los recuerdos.
4. Establecer las suscripciones.
5. Reconciliar cualquier actualización ocurrida durante la carga.
6. Mostrar la interfaz correspondiente.

## Actualización

Cuando se produzca un cambio:

1. Guardarlo correctamente en Supabase.
2. Recibir la respuesta del servidor.
3. Actualizar el estado local.
4. Notificar al otro dispositivo mediante Realtime.
5. Actualizar su interfaz.

Ejemplos:

- Yani completa ping pong y el administrador ve el regalo desbloqueado.
- El administrador agrega un comodín y Yani lo ve inmediatamente.
- El administrador deshabilita los go karts y dejan de estar disponibles.
- Se sube una fotografía desde cualquiera de los teléfonos y aparece en el álbum compartido.

## Reconexión

Implementar recuperación de información:

- Al recuperar internet.
- Al regresar a la pestaña.
- Al volver a abrir el navegador.
- Al restablecerse una suscripción.
- Cuando exista un conflicto de versión.

No depender únicamente de Realtime para garantizar consistencia.

Realizar consultas de reconciliación cuando sea necesario.

Ignorar actualizaciones antiguas cuando ya exista una versión más reciente.

Gestionar correctamente la limpieza de suscripciones.

## Indicadores

Mostrar estados como:

- Sincronizado.
- Guardando cambios.
- Reconectando.
- Sin conexión.
- Error de sincronización.

En la interfaz de Yani, estos indicadores deben ser discretos.

En el administrador, pueden ser más visibles y detallados.

---

# 26. PERSISTENCIA LOCAL Y FUNCIONAMIENTO SIN CONEXIÓN

Supabase será siempre la fuente definitiva de información.

## LocalStorage

Utilizar únicamente para:

- Último estado confirmado por el servidor.
- Configuraciones visuales locales.
- Preferencias de navegación.
- Información ligera de recuperación.

No utilizar LocalStorage como fuente principal del progreso.

No sobrescribir el estado de Supabase con una caché local antigua.

## IndexedDB

Utilizar para:

- Fotografías pendientes de subida.
- Blobs.
- Metadatos pendientes.
- Identificadores de operaciones de subida.

## Sin conexión

Si se pierde internet:

- Mostrar el último estado conocido.
- Indicar que la información podría estar desactualizada.
- Permitir consultar las actividades previamente cargadas.
- Permitir capturar fotografías pendientes.
- Conservar dichas fotografías hasta recuperar conexión.

Las operaciones que modifiquen el progreso compartido podrán requerir internet.

No es obligatorio implementar una cola offline compleja para todas las transiciones.

Es preferible informar que se necesita recuperar la conexión antes de confirmar una decisión.

## PWA opcional

Si el tiempo y la estabilidad lo permiten, implementar un service worker para cachear los recursos principales.

Si se incorpora esta funcionalidad:

- Probar explícitamente la carga sin conexión.
- Evitar mostrar estados de servidor antiguos como definitivos.
- Evitar actualizaciones que interrumpan la celebración.
- Documentar el comportamiento real.

No afirmar que existe soporte completo offline si no está implementado y validado.

---

# 27. CONFIGURACIÓN DE SUPABASE SIN AUTENTICACIÓN

La aplicación accederá mediante la clave pública de Supabase.

Utilizar el rol `anon`.

No implementar Supabase Auth.

## Configuración requerida

- Crear las tablas.
- Crear las restricciones.
- Crear los índices.
- Crear las funciones RPC.
- Crear el estado inicial.
- Crear el bucket de imágenes.
- Configurar Storage.
- Configurar Realtime.
- Configurar RLS.
- Configurar los permisos mínimos necesarios.

## Políticas RLS

Mantener Row Level Security habilitado.

Conceder al rol `anon` únicamente las operaciones necesarias para esta aplicación.

Restringir las operaciones al identificador de la aventura configurada y al bucket correspondiente cuando sea viable.

Preferentemente:

- Permitir lectura de la aventura.
- Permitir lectura del estado.
- Evitar modificaciones directas arbitrarias del estado.
- Canalizar las transiciones mediante funciones RPC.
- Permitir las operaciones de fotografías requeridas.
- Limitar los permisos de Storage al bucket y prefijo configurados.

Si se utilizan funciones `SECURITY DEFINER`, aplicar una configuración segura de `search_path`, permisos explícitos de ejecución, referencias calificadas y validación de parámetros.

No utilizar funciones genéricas que permitan ejecutar SQL arbitrario.

## Storage

Utilizar un bucket con políticas explícitas de acceso para `anon`.

Puede mantenerse técnicamente como bucket no público y utilizar mecanismos de lectura permitidos para clientes anónimos, como URLs firmadas de duración limitada.

Esto no constituye privacidad real si cualquier cliente anónimo autorizado por las políticas puede obtener acceso.

Implementar restricciones de tamaño y tipos MIME.

## Limitaciones aceptadas

Se acepta expresamente que:

- La ruta administrativa no está protegida.
- Cualquier persona que conozca la URL podría acceder.
- La clave pública puede ser inspeccionada.
- Los endpoints anónimos pueden invocarse directamente.
- Los identificadores de aventura no son contraseñas.
- Las sorpresas ocultas visualmente pueden ser inspeccionables en el código o los datos.
- Las fotografías accesibles mediante políticas anónimas no cuentan con privacidad real.

No presentar `noindex`, rutas ocultas, UUID o controles de frontend como medidas de autenticación.

Utilizar un proyecto Supabase dedicado exclusivamente a esta aplicación.

No almacenar información sensible innecesaria.

Nunca exponer claves secretas, claves `service_role`, contraseñas de PostgreSQL ni credenciales administrativas en el frontend.

---

# 28. VARIABLES DE ENTORNO

Crear un archivo `.env.example` con:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_ADVENTURE_ID=
```

Si se utiliza una configuración adicional, documentarla.

Implementar validación de las variables al iniciar la aplicación.

Mostrar un mensaje comprensible si falta configuración.

No incluir credenciales reales en el repositorio.

Documentar cuáles variables son públicas por pertenecer al frontend.

No utilizar variables con prefijo `VITE_` para almacenar secretos.

---

# 29. ARQUITECTURA DEL PROYECTO

Utilizar una arquitectura modular y mantenible.

Estructura sugerida:

```text
un-dia-para-ti/
├── public/
│   ├── images/
│   │   ├── activities/
│   │   ├── gifts/
│   │   ├── decorations/
│   │   └── placeholders/
│   ├── fonts/
│   ├── favicon.svg
│   └── robots.txt
├── src/
│   ├── app/
│   │   ├── router.tsx
│   │   └── providers.tsx
│   ├── components/
│   │   ├── common/
│   │   ├── layout/
│   │   ├── adventure/
│   │   ├── chapters/
│   │   ├── activities/
│   │   ├── gifts/
│   │   ├── wildcards/
│   │   ├── memories/
│   │   └── admin/
│   ├── pages/
│   │   ├── participant/
│   │   │   ├── WelcomePage.tsx
│   │   │   ├── AdventurePage.tsx
│   │   │   ├── ChapterPage.tsx
│   │   │   ├── GiftsPage.tsx
│   │   │   ├── MemoriesPage.tsx
│   │   │   └── FinalPage.tsx
│   │   └── admin/
│   │       ├── DashboardPage.tsx
│   │       ├── ActivitiesPage.tsx
│   │       ├── GiftsPage.tsx
│   │       ├── MemoriesPage.tsx
│   │       └── SettingsPage.tsx
│   ├── config/
│   │   ├── adventure.ts
│   │   ├── chapters.ts
│   │   ├── activities.ts
│   │   ├── gifts.ts
│   │   ├── messages.ts
│   │   └── theme.ts
│   ├── domain/
│   │   ├── adventureRules.ts
│   │   ├── adventureSelectors.ts
│   │   ├── adventureActions.ts
│   │   └── initialState.ts
│   ├── context/
│   │   └── AdventureContext.tsx
│   ├── hooks/
│   │   ├── useAdventure.ts
│   │   ├── useRealtime.ts
│   │   ├── useWildcards.ts
│   │   ├── useMemories.ts
│   │   └── useConnection.ts
│   ├── services/
│   │   ├── adventureService.ts
│   │   ├── realtimeService.ts
│   │   ├── memoryService.ts
│   │   ├── imageService.ts
│   │   ├── uploadQueueService.ts
│   │   ├── localStorageService.ts
│   │   └── backupService.ts
│   ├── lib/
│   │   ├── supabase.ts
│   │   └── indexedDb.ts
│   ├── types/
│   │   ├── adventure.ts
│   │   ├── memory.ts
│   │   └── database.ts
│   ├── utils/
│   ├── tests/
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── config.toml
├── .env.example
├── .gitignore
├── package.json
├── vite.config.ts
├── tsconfig.json
├── vercel.json
├── SPECIFICATION.md
├── IMPLEMENTATION_PLAN.md
└── README.md
```

La estructura es orientativa.

Puedes simplificarla cuando sea conveniente, manteniendo la separación entre:

- Interfaz.
- Reglas de negocio.
- Configuración.
- Estado.
- Servicios.
- Persistencia.
- Sincronización.
- Pruebas.

No crear una arquitectura innecesariamente fragmentada.

---

# 30. COMPONENTES REUTILIZABLES

Considerar los siguientes componentes:

## Componentes generales

- `AppLayout`
- `LoadingScreen`
- `ErrorState`
- `ConnectionIndicator`
- `ConfirmationDialog`
- `BottomNavigation`
- `CelebrationAnimation`

## Experiencia de cumpleaños

- `WelcomeCard`
- `AdventureMap`
- `ChapterCard`
- `ChapterProgress`
- `LockedChapter`
- `ActivityCard`
- `ActivityReveal`
- `FixedActivity`
- `FreeOrderActivity`
- `RandomActivitySelector`
- `MysteryCard`
- `ChoiceActivity`
- `WildcardCounter`
- `GiftBox`
- `GiftReveal`
- `GiftCollection`
- `LoveLetter`
- `FinalCelebration`

## Fotografías

- `MemoryCapture`
- `ImagePreview`
- `UploadProgress`
- `PendingUploads`
- `MemoryGallery`
- `PhotoViewer`
- `MemoryCard`

## Administración

- `AdminDashboard`
- `CurrentActivityPanel`
- `ActivityAvailabilityPanel`
- `WildcardManager`
- `GiftManager`
- `EventHistory`
- `ResetAdventureDialog`

Los nombres son orientativos.

Prioriza reutilización y claridad.

---

# 31. PERSONALIZACIÓN

Centralizar la personalización en archivos claramente identificados.

Debe ser sencillo modificar:

- Nombre de la cumpleañera.
- Fecha.
- Mensajes románticos.
- Ilustraciones.
- Fotografías.
- Colores.
- Tipografías.
- Actividades.
- Pistas.
- Regalos.
- Duraciones.
- Comodines iniciales.
- Horarios.
- Nombres de establecimientos.
- Direcciones.
- Enlaces de ubicación.
- Mensajes de despedida.

La modificación de estos elementos no debería requerir alterar las reglas de negocio.

Incluir recursos gráficos provisionales locales.

La aplicación debe verse completa aun cuando todavía no se hayan proporcionado fotografías personales.

Utilizar placeholders apropiados y mecanismos de respaldo.

No incluir imágenes rotas.

No incluir fotografías privadas en archivos públicos del proyecto sin advertir que serán accesibles públicamente.

Documentar cómo utilizar Supabase Storage para incorporar fotografías personales adicionales.

---

# 32. MANEJO DE ERRORES

Contemplar como mínimo:

- Falta de conexión.
- Configuración incorrecta de Supabase.
- Proyecto Supabase no disponible.
- Aventura inexistente.
- Respuesta inválida.
- Estado local desactualizado.
- Conflicto de versión.
- Pulsaciones rápidas.
- Acciones duplicadas.
- Recarga durante una animación.
- Cierre del navegador durante una actividad.
- Interrupción durante la subida de fotografías.
- Archivos incompatibles.
- Archivos demasiado grandes.
- Falta de almacenamiento local.
- Cuota de Storage agotada.
- Fallo al registrar metadatos.
- Actividades deshabilitadas.
- Ausencia de opciones disponibles.
- Uso inválido de comodines.
- Regalos duplicados.
- Reinicio accidental.
- Suscripciones Realtime interrumpidas.
- Respaldos inválidos.

Mostrar mensajes claros y amigables.

En la interfaz administrativa pueden incluirse detalles técnicos adicionales.

No mostrar una pantalla en blanco ante errores recuperables.

No permitir que un error al guardar una fotografía impida necesariamente continuar con el cumpleaños.

---

# 33. PRUEBAS Y CRITERIOS DE ACEPTACIÓN

Implementar pruebas de las reglas críticas y validar el recorrido completo.

## Escenario 1 — Inicio

Abrir `/cumpleanera`, comenzar la aventura y comprobar que el administrador recibe el nuevo estado.

## Escenario 2 — Actividad fija

Revelar el desayuno, completarlo, omitir fotografías y avanzar.

## Escenario 3 — Orden libre

Completar masaje, Mario Kart y ping pong.

Validar que:

- Los regalos sean correctos.
- El orden se conserve.
- No existan duplicados.
- El capítulo termine solamente al completar las tres actividades.

Probar las seis combinaciones posibles del orden.

## Escenario 4 — Regalos duplicados

Pulsar varias veces el botón de completar o recibir un regalo.

No debe duplicarse información.

## Escenario 5 — Cartas misteriosas

Revelar una actividad exterior y aceptarla sin utilizar comodines.

## Escenario 6 — Uso de comodines

Descubrir tres actividades diferentes utilizando dos comodines.

Seleccionar una actividad previamente revelada.

Verificar que no se consuma un comodín adicional.

## Escenario 7 — Persistencia del mazo

Recargar la página después de revelar una carta.

Verificar que el mazo, las cartas reveladas y los comodines permanezcan iguales.

## Escenario 8 — Comodín gastronómico

Seleccionar pizza, cambiar a sushi y confirmar.

Verificar que el comodín se haya consumido correctamente.

## Escenario 9 — Cancelación de selección

Cancelar antes de descubrir otra carta o confirmar un cambio gastronómico.

Verificar que no se consuma un comodín.

## Escenario 10 — Sincronización de progreso

Abrir ambas interfaces simultáneamente.

Realizar una elección desde `/cumpleanera`.

Verificar que aparezca en `/admin` sin recargar manualmente.

## Escenario 11 — Sincronización administrativa

Otorgar un comodín desde `/admin`.

Verificar que aparezca en la aplicación de Yani.

## Escenario 12 — Actividades deshabilitadas

Deshabilitar los go karts.

Verificar que no puedan revelarse ni confirmarse posteriormente.

## Escenario 13 — Concurrencia

Realizar dos operaciones desde dispositivos diferentes al mismo tiempo.

Verificar que ninguna sobrescriba incorrectamente la otra.

## Escenario 14 — Fotografías compartidas

Subir una fotografía desde `/admin`.

Verificar que aparezca en `/cumpleanera`.

Repetir en sentido contrario.

## Escenario 15 — Fotografías pendientes

Simular pérdida de conexión durante una subida.

Verificar que el archivo quede pendiente y pueda sincronizarse posteriormente sin duplicarse.

## Escenario 16 — Recuperación de estado

Cerrar el navegador y abrirlo nuevamente durante una actividad.

Verificar que se recupere el progreso.

## Escenario 17 — Nuevo dispositivo

Abrir la aplicación en otro navegador.

Verificar que recupere la aventura existente y no cree una nueva.

## Escenario 18 — Disponibilidad limitada

Dejar habilitada una sola actividad exterior.

Verificar que pueda seleccionarse correctamente.

Deshabilitar todas las actividades y comprobar que exista un estado recuperable.

## Escenario 19 — Finalización

Completar los siete capítulos.

Verificar:

- Regalos.
- Actividades.
- Selecciones.
- Mensaje final.
- Álbum.
- Resumen.
- Persistencia.

## Escenario 20 — Reinicio

Verificar que:

- Reiniciar progreso conserve fotografías.
- El reinicio completo solicite confirmación adicional.
- Ambos dispositivos reciban el nuevo estado.
- Operaciones pendientes antiguas no restauren datos eliminados accidentalmente.

## Escenario 21 — Descarga del álbum

Descargar las fotografías en un archivo ZIP.

Verificar que el archivo generado sea válido.

## Escenario 22 — Navegación directa

Abrir directamente `/cumpleanera` y `/admin`.

Recargar ambas rutas.

No deben existir errores 404 en producción.

## Validaciones técnicas obligatorias

Ejecutar:

- Pruebas unitarias.
- Pruebas de componentes relevantes.
- Validación de TypeScript.
- ESLint.
- Build de producción.
- Pruebas de integración cuando exista un entorno Supabase configurado.
- Pruebas end-to-end cuando el entorno lo permita.

Validar tamaños de pantalla móviles.

Realizar un recorrido completo desde el inicio hasta el final.

Probar explícitamente el funcionamiento en dos dispositivos o contextos independientes del navegador.

No afirmar que una prueba fue ejecutada exitosamente si no se realizó realmente.

---

# 34. DESPLIEGUE EN VERCEL

Preparar el proyecto para su publicación en Vercel.

## Requerimientos

- Build de producción correcto.
- Compatibilidad con HTTPS.
- Variables de entorno configurables.
- Configuración SPA para acceso directo a rutas.
- Ausencia de referencias a rutas locales de desarrollo.
- Recursos estáticos correctamente referenciados.
- Favicon personalizado.
- Título de página.
- Metadatos apropiados.
- Configuración `noindex` para reducir la indexación accidental.

Documentar que `noindex` no protege el acceso a la aplicación.

## Configuración de rutas

Crear una configuración de Vercel adecuada para React Router y Vite.

Las rutas:

```text
/cumpleanera
/admin
```

deberán funcionar al abrirlas directamente y al recargar.

## Configuración de Supabase

Entregar instrucciones paso a paso para:

1. Crear un proyecto Supabase dedicado.
2. Ejecutar las migraciones SQL.
3. Crear la aventura inicial.
4. Obtener su identificador.
5. Configurar el bucket.
6. Configurar las políticas RLS.
7. Configurar Realtime.
8. Obtener la URL del proyecto.
9. Obtener la clave pública.
10. Configurar las variables de entorno locales.
11. Configurar las variables de entorno de Vercel.
12. Validar la conexión.

## Código QR

Documentar cómo generar un código QR estático a partir de la URL definitiva de producción.

Debe dirigir exclusivamente a la ruta `/cumpleanera`.

No depender de servicios de redirección de pago ni de códigos QR que puedan caducar.

Si resulta conveniente, incluir un script local para generar el QR como SVG o PNG.

No generar el código definitivo utilizando una URL inventada.

Probar el QR desde un teléfono antes de imprimir la tarjeta.

---

# 35. PRIORIDADES DE IMPLEMENTACIÓN

La aplicación debe estar preparada para utilizarse el 5 de diciembre de 2026.

Priorizar la estabilidad y las funcionalidades esenciales.

## Prioridad 0 — Funcionalidades críticas

- Inicialización del proyecto.
- Configuración de Supabase.
- Migraciones.
- Arquitectura de estado.
- Operaciones RPC.
- Sincronización en tiempo real.
- Rutas `/cumpleanera` y `/admin`.
- Diseño mobile-first.
- Pantalla de bienvenida.
- Mapa de capítulos.
- Actividades fijas.
- Actividades de orden libre.
- Cartas misteriosas.
- Comodines.
- Selección gastronómica.
- Regalos.
- Capítulo final.
- Panel administrativo básico.
- Captura y subida de fotografías.
- Álbum compartido.
- Persistencia.
- Build de producción.

## Prioridad 1 — Estabilidad y experiencia

- Panel administrativo completo.
- Historial de acciones.
- Manejo de concurrencia.
- Reintentos de subida.
- Fotografías pendientes mediante IndexedDB.
- Manejo de errores.
- Animaciones.
- Exportación de fotografías.
- Respaldos.
- Accesibilidad.
- Pruebas completas.
- Personalización visual.
- Preparación para despliegue.

El control de concurrencia y las validaciones críticas mínimas también deben estar presentes desde la implementación de las operaciones RPC de prioridad 0.

## Prioridad 2 — Mejoras opcionales

- Collage descargable.
- Instalación como PWA.
- Caché offline de recursos.
- Animaciones decorativas adicionales.
- Mensajes sorpresa extra.
- Composiciones avanzadas de recuerdos.

No sacrificar la estabilidad del flujo principal por implementar funcionalidades opcionales.

---

# 36. ENTREGABLES ESPERADOS

Al finalizar, entregar:

1. Proyecto completo con código fuente.
2. Frontend funcional.
3. Interfaz de la cumpleañera.
4. Interfaz administrativa.
5. Configuración de los siete capítulos.
6. Mecánicas de azar.
7. Sistema de comodines.
8. Sistema de regalos.
9. Sincronización en tiempo real.
10. Migraciones SQL.
11. Datos iniciales.
12. Funciones RPC.
13. Políticas RLS.
14. Configuración de Storage.
15. Captura y procesamiento de imágenes.
16. Álbum compartido.
17. Gestión de fotografías pendientes.
18. Exportación de recuerdos.
19. Pruebas automatizadas.
20. Configuración para Vercel.
21. Archivo `.env.example`.
22. Recursos gráficos provisionales.
23. README completo.
24. Plan de implementación actualizado.
25. Informe de validación final.

---

# 37. DOCUMENTACIÓN

El README deberá incluir:

- Descripción del proyecto.
- Arquitectura.
- Tecnologías utilizadas.
- Requisitos de instalación.
- Comandos de instalación.
- Comandos de desarrollo.
- Comandos de pruebas.
- Comandos de validación de TypeScript.
- Comandos de build.
- Configuración de Supabase.
- Ejecución de migraciones.
- Creación de datos iniciales.
- Configuración de Storage.
- Configuración de Realtime.
- Configuración de variables de entorno.
- Explicación de las rutas.
- Instrucciones de personalización.
- Ubicación de mensajes e imágenes.
- Funcionamiento del administrador.
- Funcionamiento de las fotografías.
- Funcionamiento de los comodines.
- Funcionamiento de la sincronización.
- Instrucciones de respaldo.
- Instrucciones de reinicio.
- Preparación del cumpleaños.
- Instrucciones de despliegue en Vercel.
- Generación del código QR.
- Limitaciones conocidas.
- Implicaciones de utilizar acceso anónimo sin autenticación.
- Consideraciones sobre cuotas de almacenamiento y disponibilidad del servicio.

Documentar que el almacenamiento en Supabase depende de la continuidad y disponibilidad del proyecto.

Recomendar descargar una copia del álbum para conservar los recuerdos independientemente de la aplicación.

---

# 38. INSTRUCCIONES PARA EL AGENTE DE PROGRAMACIÓN

Si tienes acceso al sistema de archivos, terminal y herramientas de programación, procede de la siguiente manera.

## Fase 1 — Análisis

1. Inspecciona el directorio de trabajo.
2. Determina si existe un proyecto previo.
3. Conserva archivos útiles.
4. Analiza completamente esta especificación.
5. Crea `IMPLEMENTATION_PLAN.md`.
6. Define fases, tareas y criterios verificables.
7. Identifica los requisitos críticos.

## Fase 2 — Base técnica

1. Inicializa el proyecto.
2. Instala dependencias.
3. Configura TypeScript.
4. Configura Tailwind.
5. Configura React Router.
6. Configura el cliente Supabase.
7. Crea los modelos.
8. Crea las migraciones SQL.
9. Crea las funciones RPC.
10. Configura la persistencia.

## Fase 3 — Experiencia de cumpleaños

1. Implementa la bienvenida.
2. Implementa el mapa de aventura.
3. Implementa los capítulos fijos.
4. Implementa las actividades de orden libre.
5. Implementa las cartas misteriosas.
6. Implementa los comodines.
7. Implementa la selección gastronómica.
8. Implementa los regalos.
9. Implementa el capítulo final.

## Fase 4 — Administración y sincronización

1. Implementa `/admin`.
2. Implementa el dashboard.
3. Implementa las acciones administrativas.
4. Implementa Realtime.
5. Implementa el control de versiones.
6. Implementa el historial de acciones.
7. Valida las modificaciones simultáneas.

## Fase 5 — Recuerdos

1. Implementa captura de fotografías.
2. Implementa selección de archivos.
3. Implementa procesamiento.
4. Implementa Storage.
5. Implementa metadatos.
6. Implementa el álbum.
7. Implementa reintentos.
8. Implementa fotografías pendientes.
9. Implementa exportación.

## Fase 6 — Diseño y calidad

1. Refina la identidad visual.
2. Incorpora ilustraciones.
3. Implementa animaciones.
4. Valida accesibilidad.
5. Valida tamaños de pantalla.
6. Implementa estados de carga y errores.
7. Revisa toda la navegación.

## Fase 7 — Pruebas y entrega

1. Ejecuta las pruebas.
2. Corrige errores.
3. Ejecuta TypeScript.
4. Ejecuta ESLint.
5. Ejecuta el build de producción.
6. Valida las rutas.
7. Completa la documentación.
8. Actualiza `IMPLEMENTATION_PLAN.md`.
9. Presenta un informe final.

## Reglas de ejecución

- No te limites a mostrar fragmentos de código si puedes crear los archivos directamente.
- No detengas el desarrollo después de inicializar el proyecto.
- No entregues únicamente un prototipo visual.
- No dejes botones decorativos sin comportamiento.
- No simules sincronización en tiempo real.
- No utilices datos falsos como sustituto permanente de Supabase.
- No inventes credenciales.
- No inventes resultados de pruebas.
- No solicites confirmación después de cada fase.
- Continúa de manera autónoma mientras las decisiones se encuentren dentro del alcance definido.
- Si existe una ambigüedad menor, selecciona una solución razonable y documéntala.
- Si una funcionalidad no puede completarse debido a limitaciones del entorno, documenta claramente la razón.
- Si todavía no existen credenciales de Supabase, prepara completamente las migraciones, integración y configuración, y continúa con las pruebas que puedan realizarse localmente.
- Diferencia claramente las funcionalidades implementadas de aquellas cuya integración real todavía requiere configuración.
- No despliegues en cuentas externas sin contar con el acceso y autorización necesarios.
- Prioriza una aplicación estable antes que una arquitectura innecesariamente sofisticada.

---

# 39. INFORME FINAL DEL DESARROLLO

Al concluir, proporciona:

## Resumen técnico

- Arquitectura implementada.
- Tecnologías utilizadas.
- Estructura del proyecto.
- Decisiones relevantes.

## Estado funcional

- Funcionalidades completadas.
- Funcionalidades pendientes.
- Funcionalidades opcionales implementadas.
- Limitaciones conocidas.

## Validación

- Pruebas realmente ejecutadas.
- Resultados.
- Errores encontrados y corregidos.
- Resultado de TypeScript.
- Resultado de ESLint.
- Resultado del build.
- Resultado de las pruebas de sincronización.
- Resultado de las pruebas de fotografías.

## Instrucciones de ejecución

- Instalación.
- Configuración de Supabase.
- Configuración de variables de entorno.
- Ejecución local.
- Personalización.
- Despliegue.
- Generación del código QR.
- Preparación del estado definitivo.

---

# 40. RESULTADO FINAL ESPERADO

El resultado debe ser una aplicación web completamente funcional que Yani pueda abrir escaneando un código QR desde su celular.

La aplicación debe permitirle vivir una aventura personalizada durante su cumpleaños.

Podrá descubrir actividades, elegir su recorrido, utilizar comodines, desbloquear regalos, recibir mensajes y guardar fotografías.

Mientras tanto, yo podré acceder desde mi celular mediante `/admin`, consultar sus decisiones en tiempo real y administrar la experiencia.

Ambos dispositivos compartirán una única aventura, una única fuente de información y un único álbum de recuerdos mediante Supabase.

No existirán cuentas, contraseñas ni pantallas de autenticación.

Al terminar el cumpleaños, la aplicación se transformará en un recuerdo digital compartido que ambos podremos volver a consultar.

La experiencia debe ser romántica, divertida, visualmente atractiva, intuitiva, estable y completamente funcional.

Quiero que la aplicación refleje el cariño, la intención y el esfuerzo detrás de la preparación de este día especial.

**Comienza ahora con el análisis y la construcción completa del proyecto «Un día para ti».**