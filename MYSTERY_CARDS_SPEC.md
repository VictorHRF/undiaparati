# Solicitud de modificación funcional y visual — Un día para ti

## 1. Contexto

Actualmente existe una aplicación web completamente funcional llamada «Un día para ti», desarrollada para el cumpleaños de mi novia, Yani.

La aplicación ya se encuentra construida y desplegada en Vercel, utilizando React, TypeScript, Supabase, PostgreSQL, Supabase Storage y Supabase Realtime.

Cuenta con dos interfaces:

- `/cumpleanera`: experiencia interactiva de cumpleaños.
- `/admin`: panel del organizador.

Ambas interfaces comparten una única aventura sincronizada.

La aplicación funciona correctamente, por lo que no quiero reconstruirla desde cero ni modificar funcionalidades que no estén relacionadas con esta solicitud.

Quiero mejorar las mecánicas de selección y revelación de actividades para incrementar el misterio, la sorpresa y la sensación de exploración durante el cumpleaños.

## 2. Objetivo general

Modificar la experiencia de selección de actividades para que la usuaria encuentre tarjetas misteriosas en prácticamente todos los capítulos.

Las tarjetas deberán ocultar inicialmente la actividad real y permitir descubrirla mediante una interacción y una animación de revelación.

Internamente existirán tres tipos de selección:

1. Selección simulada: varias tarjetas visualmente diferentes conducen a un mismo resultado.
2. Selección aleatoria: se descubre una actividad seleccionada entre las opciones pendientes.
3. Selección mediante pistas: cada tarjeta representa una opción diferente, pero su contenido permanece oculto hasta seleccionarla.

La usuaria no necesita conocer estas diferencias internas.

Visualmente, todas las mecánicas deben formar parte de una experiencia coherente.

## 3. Restricciones generales

Antes de realizar modificaciones:

- Inspecciona la arquitectura y los componentes existentes.
- Identifica las reglas de negocio implementadas.
- Revisa los modelos de datos.
- Revisa las funciones RPC de Supabase.
- Revisa los mecanismos de sincronización.
- Identifica componentes que puedan reutilizarse.

No reconstruyas el proyecto desde cero.

Conserva:

- La identidad visual existente.
- La navegación.
- El mapa de capítulos.
- El panel administrativo.
- La sincronización en tiempo real.
- El almacenamiento de fotografías.
- El sistema de regalos.
- El sistema de comodines.
- El álbum de recuerdos.
- La persistencia del progreso.
- Las funcionalidades que actualmente trabajan correctamente.

Si resulta necesario modificar el esquema de datos o las funciones RPC, genera migraciones incrementales compatibles con la implementación existente.

No elimines tablas, fotografías ni información de producción.

## 4. Modificación del capítulo del desayuno

### Comportamiento actual esperado

El desayuno es una actividad fija que se revela directamente mediante un botón o tarjeta.

### Nuevo comportamiento

Mostrar tres tarjetas misteriosas que aparenten ser tres alternativas diferentes.

Sin embargo, las tres tarjetas conducirán a la misma actividad real:

**Desayuno en casa: chilaquiles preparados por mí.**

### Diseño sugerido

Tarjeta 1:

- Nombre: Un nuevo amanecer.
- Símbolo: Sol.
- Color: Tonalidad cálida.

Tarjeta 2:

- Nombre: Un toque de amor.
- Símbolo: Corazón.
- Color: Rosa pastel.

Tarjeta 3:

- Nombre: Una dulce sorpresa.
- Símbolo: Estrella o destello.
- Color: Verde salvia o lavanda.

Las tarjetas deberán ser visualmente diferentes, pero no mostrar fotografías de alimentos ni pistas que prometan desayunos específicos.

### Flujo

1. Mostrar el mensaje introductorio.
2. Mostrar tres tarjetas misteriosas.
3. Permitir seleccionar una tarjeta.
4. Realizar una animación de revelación.
5. Mostrar la actividad real: chilaquiles preparados por mí.
6. Continuar con el flujo existente de actividad en curso.
7. Permitir completar el desayuno.
8. Mantener la captura de fotografías y el avance al siguiente capítulo.

### Reglas de negocio

- Las tres tarjetas tienen el mismo resultado.
- No introducir actividades de desayuno adicionales.
- No utilizar comodines.
- No permitir repetir la selección una vez revelada.
- No informar a la usuaria que todas las tarjetas tienen el mismo resultado.
- Guardar la tarjeta seleccionada cuando sea necesario para recuperar el estado visual.
- Si se recarga la aplicación, mostrar la actividad ya revelada.
- Sincronizar correctamente la selección con el administrador.

## 5. Modificación del capítulo de actividades en casa

### Contexto

Existen tres actividades obligatorias:

- Ping pong.
- Masaje relajante.
- Mario Kart.

Cada actividad tiene un regalo asociado:

- Ping pong: juego de mesa.
- Masaje: Crocs.
- Mario Kart: llavero de Mario Bros.

Actualmente, la usuaria puede elegir directamente entre las actividades pendientes, posiblemente mediante nombres o pistas que permiten identificarlas.

Quiero sustituir esta selección directa por una experiencia de selección completamente misteriosa.

### Nuevo funcionamiento

El capítulo estará compuesto por tres rondas.

En cada ronda deberán aparecer exactamente tres tarjetas misteriosas, independientemente del número de actividades pendientes.

Las tarjetas podrán tener símbolos, colores y nombres abstractos, pero no deberán mostrar pistas que permitan identificar anticipadamente la actividad real.

### Primera ronda

Existen tres actividades pendientes.

Al seleccionar cualquiera de las tres tarjetas, se deberá revelar una actividad elegida aleatoriamente entre:

- Ping pong.
- Masaje.
- Mario Kart.

Después de finalizar la actividad:

- Desbloquear su regalo correspondiente.
- Mantener la captura de fotografías.
- Marcar la actividad como completada.
- Iniciar la segunda ronda.

### Segunda ronda

Existen dos actividades pendientes.

Volver a mostrar exactamente tres tarjetas misteriosas.

Al seleccionar cualquiera de ellas, revelar aleatoriamente una de las dos actividades que todavía no se han realizado.

No permitir seleccionar nuevamente una actividad completada.

Después de finalizar la actividad y recibir su regalo, iniciar la tercera ronda.

### Tercera ronda

Existe una única actividad pendiente.

Volver a mostrar exactamente tres tarjetas misteriosas.

Cualquiera de las tres tarjetas deberá revelar la última actividad pendiente.

Después de completar la actividad, entregar su regalo y finalizar el capítulo.

### Identidad visual de las cartas

Utilizar símbolos abstractos como:

- Luna.
- Estrella.
- Corazón.
- Sol.
- Flor.
- Mariposa.
- Diamante.
- Destellos.

Evitar símbolos relacionados directamente con ping pong, masajes o Mario Kart antes de revelar la actividad.

Los diseños pueden variar entre rondas para transmitir una sensación de novedad.

### Reglas de negocio

- Mostrar siempre tres tarjetas por ronda.
- Seleccionar únicamente actividades pendientes.
- No repetir actividades.
- Completar las tres actividades antes de finalizar el capítulo, salvo modificaciones administrativas excepcionales.
- No utilizar comodines en este capítulo.
- No consumir comodines de otros capítulos.
- Mantener la asociación original entre actividades y regalos.
- No asociar permanentemente una actividad específica a un símbolo o color.
- Registrar el orden real de las actividades.
- Guardar el número de ronda.
- Guardar la tarjeta seleccionada.
- Guardar la actividad revelada.
- Recuperar correctamente el estado al recargar la página.
- Evitar que recargar la aplicación genere otra actividad aleatoria.
- Evitar duplicaciones por pulsaciones rápidas.
- Evitar selecciones simultáneas desde ambos dispositivos.
- Sincronizar las rondas y actividades con Supabase.
- Mantener los controles administrativos existentes.

La selección aleatoria deberá resolverse una única vez por ronda y persistirse de manera atómica antes de mostrar el resultado definitivo.

Preferentemente, ejecutar la selección aleatoria y las validaciones críticas mediante las funciones RPC existentes o una nueva función RPC compatible.

No utilizar un resultado aleatorio temporal generado únicamente durante el renderizado de React.

## 6. Capítulo de actividad exterior

Mantener las funcionalidades existentes de este capítulo.

Conservar:

- Actividades exteriores disponibles.
- Sistema de cartas misteriosas.
- Selección aleatoria.
- Pistas.
- Dos comodines iniciales.
- Posibilidad de otorgar comodines adicionales.
- Administración de disponibilidad.
- Confirmación definitiva.
- Persistencia del mazo.
- Sincronización entre dispositivos.

Únicamente realizar ajustes visuales cuando sean necesarios para mantener una identidad coherente con las nuevas tarjetas de los demás capítulos.

## 7. Modificación del capítulo de la comida

### Objetivo

Las opciones gastronómicas deben presentarse como incógnitas.

Cada tarjeta representará una opción diferente, pero la usuaria únicamente podrá consultar una pista antes de seleccionarla.

### Opciones

| Actividad real | Nombre misterioso | Pista |
|---|---|---|
| Pizza | Un clásico irresistible | Algo caliente que podemos compartir. |
| Sushi | Un viaje inesperado | Una combinación de sabores de tierras lejanas. |
| KFC | Una sorpresa crujiente | El secreto está en su textura. |
| Carl's Jr. | Un gran antojo | Varias capas de felicidad. |
| Alitas | Una explosión de sabor | Tú decides qué tan atrevido será el sabor. |

### Diseño previo a la revelación

Cada tarjeta deberá mostrar únicamente:

- Nombre misterioso.
- Pista breve.
- Símbolo abstracto.
- Elementos decorativos.
- Color o identidad visual.

No mostrar inicialmente:

- Nombre real de la comida.
- Nombre del restaurante.
- Logotipo.
- Fotografía del alimento.
- Emoji que identifique directamente la comida.
- Información que revele de manera explícita el resultado.

### Flujo

1. Mostrar las opciones gastronómicas habilitadas.
2. Mostrar las pistas correspondientes.
3. Permitir seleccionar una tarjeta.
4. Realizar una animación de revelación.
5. Mostrar el tipo real de comida.
6. Mostrar fotografía, descripción y establecimiento, si está configurado.
7. Permitir confirmar la elección.
8. Permitir utilizar el comodín gastronómico.
9. Mantener la selección definitiva y el flujo existente.

### Comodines

Conservar las reglas actuales del comodín gastronómico.

La primera elección será gratuita.

Cambiar a una opción diferente consumirá un comodín conforme a las reglas existentes.

Cancelar el cambio no debe consumirlo.

El administrador podrá otorgar comodines adicionales.

### Reglas adicionales

- Cada tarjeta debe corresponder a una opción gastronómica real.
- Las pistas deben corresponder correctamente a su resultado.
- No mostrar opciones deshabilitadas por el administrador.
- Mantener las selecciones después de recargar.
- No cambiar la correspondencia entre una tarjeta y su pista durante una selección.
- No modificar el sistema de disponibilidad.
- No modificar la lógica de confirmación definitiva.
- Sincronizar todos los cambios con Supabase.

## 8. Modificación del capítulo del postre

### Nuevo comportamiento

Mostrar tres tarjetas misteriosas visualmente diferentes.

Las tres tarjetas conducirán al mismo resultado:

**Ir por un helado a Pastelería La Esperanza.**

### Tarjetas sugeridas

Tarjeta 1:

- Nombre: Un capricho.
- Símbolo: Destellos.

Tarjeta 2:

- Nombre: Dulce felicidad.
- Símbolo: Corazón.

Tarjeta 3:

- Nombre: Un último antojo.
- Símbolo: Estrella.

No mostrar imágenes de helados antes de la revelación.

Evitar pistas que sugieran postres específicos diferentes del plan real.

### Flujo

1. Mostrar una introducción romántica.
2. Mostrar tres tarjetas misteriosas.
3. Permitir seleccionar una.
4. Realizar una animación de revelación.
5. Mostrar el resultado real.
6. Continuar con la actividad.
7. Permitir guardar fotografías.
8. Mantener el avance hacia el capítulo final.

### Reglas

- Todas las tarjetas conducen al mismo postre.
- No crear opciones gastronómicas adicionales.
- No utilizar comodines.
- No permitir volver a seleccionar una tarjeta después de la revelación.
- Persistir la selección.
- Mantener la sincronización entre dispositivos.
- Reutilizar la misma mecánica implementada para el desayuno.

## 9. Componente reutilizable de tarjetas misteriosas

Analizar la posibilidad de crear o ampliar un componente reutilizable denominado `MysteryCardSelector` o equivalente.

Este componente deberá permitir configurar los distintos tipos de selección.

Tipos sugeridos:

- `FIXED_OUTCOME`: varias tarjetas conducen al mismo resultado.
- `RANDOM_PENDING`: la selección revela una actividad aleatoria pendiente.
- `HINT_BASED`: cada tarjeta está asociada a una opción real mediante una pista.
- `RANDOM_WITH_WILDCARDS`: selección aleatoria con comodines, correspondiente al capítulo exterior.

El componente deberá admitir propiedades configurables como:

- Número de tarjetas.
- Título.
- Mensaje introductorio.
- Símbolos.
- Colores.
- Pistas.
- Actividades disponibles.
- Estado de selección.
- Estado de revelación.
- Animaciones.
- Disponibilidad de comodines.
- Estado bloqueado.
- Estado de carga.
- Estado de sincronización.
- Callback de selección.
- Callback de confirmación.

Separar la presentación visual de las reglas de negocio.

No concentrar toda la lógica de los capítulos dentro del componente de tarjetas.

Reutilizar los componentes existentes siempre que sea posible.

## 10. Animaciones y experiencia visual

Mejorar la experiencia de selección de cartas.

Considerar:

- Aparición escalonada de las tarjetas.
- Movimiento flotante discreto.
- Destellos suaves.
- Animación al presionar una tarjeta.
- Giro de carta.
- Atenuación de tarjetas no seleccionadas.
- Expansión de la tarjeta seleccionada.
- Revelación progresiva del resultado.
- Transición hacia la pantalla de actividad.
- Confeti cuando resulte apropiado.

La animación deberá ejecutarse después de que la selección haya sido aceptada y persistida correctamente.

No mostrar un resultado definitivo si la operación de Supabase falló.

Evitar animaciones excesivamente largas.

Respetar la configuración `prefers-reduced-motion`.

Mantener la experiencia optimizada para teléfonos móviles.

## 11. Persistencia y sincronización

Todas las nuevas mecánicas deben integrarse correctamente con la arquitectura existente.

Supabase continuará siendo la fuente principal de información.

Persistir, según corresponda:

- Capítulo actual.
- Ronda actual.
- Identificador de tarjeta seleccionada.
- Actividad revelada.
- Actividades pendientes.
- Actividades completadas.
- Orden real de actividades.
- Comodines.
- Regalos.
- Estado de confirmación.

No almacenar decisiones únicamente en el estado temporal de React.

Utilizar las funciones RPC y el mecanismo existente de control de versiones.

Garantizar que:

- Recargar no permita obtener un resultado diferente.
- Abrir otro celular recupere la selección existente.
- Una acción duplicada no genere dos actividades.
- El administrador reciba las modificaciones en tiempo real.
- Las selecciones simultáneas no generen estados inconsistentes.
- Una animación interrumpida no provoque pérdida de información.

No permitir una nueva selección mientras exista una operación pendiente de confirmación por Supabase.

## 12. Panel del administrador

Actualizar el panel administrativo únicamente cuando resulte necesario para mostrar correctamente las nuevas mecánicas.

El administrador debe poder consultar:

- Ronda actual de actividades en casa.
- Actividades pendientes.
- Actividad revelada.
- Tarjeta seleccionada.
- Estado de la actividad.
- Regalo correspondiente.
- Selecciones gastronómicas.
- Progreso general.

Conservar las acciones administrativas existentes.

Si actualmente existe una funcionalidad para modificar manualmente la actividad en curso, deberá seguir funcionando con las nuevas mecánicas.

No agregar autenticación ni modificar el acceso por rutas.

## 13. Pruebas y criterios de aceptación

Antes de finalizar las modificaciones, validar los siguientes escenarios:

### Desayuno

- Aparecen exactamente tres tarjetas.
- Cualquiera de las tarjetas revela los chilaquiles.
- No se generan actividades diferentes.
- Recargar mantiene la actividad revelada.

### Actividades en casa

- Aparecen tres tarjetas en la primera ronda.
- Se revela una actividad pendiente.
- Se desbloquea el regalo correcto.
- Aparecen tres tarjetas en la segunda ronda.
- No se repite la primera actividad.
- Aparecen tres tarjetas en la tercera ronda.
- Cualquier tarjeta revela la última actividad pendiente.
- Se completan exactamente tres actividades.
- Se entregan los tres regalos correspondientes.
- El orden real queda almacenado.
- Recargar no modifica una actividad ya seleccionada.

### Comida

- Las tarjetas muestran únicamente pistas y elementos misteriosos.
- No se revela la comida mediante fotografías, nombres o iconos explícitos.
- Cada tarjeta revela la opción correspondiente.
- El comodín continúa funcionando.
- Las opciones deshabilitadas no aparecen.

### Postre

- Aparecen exactamente tres tarjetas.
- Las tres conducen al helado en Pastelería La Esperanza.
- No se consumen comodines.
- Se conserva el flujo hacia el capítulo final.

### Integración

- Ambos dispositivos mantienen el mismo estado.
- El panel administrativo refleja las selecciones.
- No existen regresiones en regalos.
- No existen regresiones en comodines.
- No existen regresiones en fotografías.
- No existen regresiones en el álbum.
- No existen regresiones en el capítulo exterior.
- El reinicio de la aventura continúa funcionando.
- No se pierde información existente en Supabase.

Ejecutar las pruebas disponibles, la validación de TypeScript, el linter y el build de producción.

## 14. Instrucciones de implementación

Realiza los cambios directamente sobre el proyecto existente.

Procede de la siguiente manera:

1. Analiza la implementación actual.
2. Identifica los componentes y archivos que requieren modificaciones.
3. Define una estrategia de cambios incremental.
4. Implementa o adapta el componente de tarjetas misteriosas.
5. Modifica el capítulo del desayuno.
6. Modifica las tres rondas de actividades en casa.
7. Modifica las tarjetas gastronómicas.
8. Modifica el capítulo del postre.
9. Ajusta los modelos de estado cuando sea necesario.
10. Genera migraciones incrementales de Supabase cuando corresponda.
11. Valida la sincronización.
12. Actualiza el administrador cuando sea necesario.
13. Ejecuta las pruebas.
14. Corrige errores.
15. Ejecuta el build de producción.

No solicites confirmación después de cada fase.

No reconstruyas funcionalidades que ya existen y funcionan correctamente.

No reinicies la base de datos de producción.

No elimines fotografías ni registros existentes.

No apliques migraciones destructivas.

No publiques automáticamente cambios en producción sin autorización.

Al finalizar, proporciona un resumen de:

- Cambios realizados.
- Componentes modificados.
- Nuevos componentes.
- Cambios en el modelo de datos.
- Migraciones SQL necesarias, si existen.
- Resultados reales de las pruebas.
- Resultado del build.
- Instrucciones necesarias para actualizar el despliegue en Vercel.

El objetivo final es incrementar el misterio y la sorpresa de la aventura sin comprometer la estabilidad de la aplicación existente.

Comienza ahora con el análisis y la implementación de estas modificaciones.