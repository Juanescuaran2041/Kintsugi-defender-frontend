# Requirements Document

> **Revisión 2026-12-12:** la sección *Decisiones* de `tasks.md` prevalece sobre este documento.

## Introduction

El **Kintsugi Defender Dashboard** es una SPA construida con Vite + React + TypeScript que permite a un analista de seguridad visualizar y controlar en tiempo real el ciclo de un ejercicio de ataque-defensa automatizado. Dos agentes de IA (atacante y defensor) ejecutan el ciclo completo: atacar → investigar → recomendar → aprobar (humano) → aplicar → reatacar → puntaje antes/después. El dashboard expone ese ciclo con estética de consola ofensiva: paneles densos, log tipo terminal y acciones con un clic. No tiene backend propio; todo el estado proviene de la API REST del backend Python + AWS ya desplegada.

## Glossary

- **Dashboard**: La SPA completa del Kintsugi Defender Dashboard.
- **Run**: Una ejecución completa del ciclo de ataque-defensa, identificada por un ID único.
- **Ciclo**: La secuencia ordenada de fases de un Run: atacar → investigar → recomendar → aprobar → aplicar → reatacar → puntaje.
- **Agente Atacante**: El agente de IA que ejecuta técnicas de ataque contra el entorno objetivo.
- **Agente Defensor**: El agente de IA que investiga los ataques y genera recomendaciones de mitigación.
- **Consola en Vivo**: Componente `LiveConsole` que muestra el log de ambos agentes en tiempo real mediante polling.
- **Matriz ATT&CK**: Componente `AttackMatrix` que visualiza las técnicas del framework MITRE ATT&CK con estados de ejecución.
- **Técnica ATT&CK**: Una técnica o sub-técnica del framework MITRE ATT&CK identificada por su ID (p. ej. T1059).
- **Línea de Tiempo**: Componente `Timeline` que muestra los eventos del ataque en orden cronológico.
- **Tarjeta de Recomendación**: Componente `RecommendationCard` que presenta una recomendación de mitigación con opciones Aprobar/Rechazar.
- **Kill Switch**: Componente `KillSwitchButton` que detiene inmediatamente el Run activo.
- **Puntaje**: Puntuación de seguridad calculada por el backend antes y después de aplicar las mitigaciones.
- **Gauge de Puntaje**: Componente `ScoreGauge` que representa visualmente el puntaje antes/después.
- **Hash de Evidencia**: Valor criptográfico que el backend calcula sobre los artefactos de evidencia de un Run.
- **Lista de Runs**: Componente `RunList` que enumera todos los Runs con su estado.
- **API**: La API REST del backend Python + AWS consumida a través de `client.ts` con Axios.
- **VITE_API_BASE_URL**: Variable de entorno que define la URL base de la API, inyectada en tiempo de build por Vite.
- **Estado de Técnica**: Valor que indica si una Técnica ATT&CK está sin ejecutar, ejecutada por el Agente Atacante o detectada por el Agente Defensor.
- **Polling**: Mecanismo de consulta periódica a la API para obtener datos actualizados sin conexión persistente.
- **Panel Izquierdo**: Sección del layout que contiene la Lista de Runs, el estado actual del ciclo y el Kill Switch.
- **Panel Central**: Sección del layout que contiene la Consola en Vivo y la Matriz ATT&CK.
- **Panel Derecho**: Sección del layout que contiene la Línea de Tiempo, las Tarjetas de Recomendación y la verificación de evidencia.
- **Barra Superior**: Banda en la parte superior del layout que muestra el Gauge de Puntaje.

---

## Requirements

### Requisito 1 — Configuración de URL de API

**Historia de usuario:** Como analista de seguridad, quiero que la URL base de la API se configure mediante la variable de entorno `VITE_API_BASE_URL`, para poder desplegar el Dashboard contra distintos entornos sin cambiar el código fuente.

#### Criterios de Aceptación

1. THE Dashboard SHALL leer la URL base de la API exclusivamente desde la variable de entorno `VITE_API_BASE_URL` en tiempo de build.
2. IF `VITE_API_BASE_URL` no está definida al iniciar el Dashboard, THEN THE Dashboard SHALL registrar un error descriptivo en la consola del navegador e impedir que `client.ts` realice peticiones HTTP.
3. THE `client.ts` SHALL configurar la instancia de Axios con `baseURL` igual al valor de `VITE_API_BASE_URL`.
4. THE `client.ts` SHALL rechazar cualquier URL de API codificada directamente en el código fuente.

---

### Requisito 2 — Lista de Runs

**Historia de usuario:** Como analista de seguridad, quiero ver la lista de todos los Runs con su estado actual, para poder seleccionar el Run que deseo monitorizar.

#### Criterios de Aceptación

1. WHEN el Dashboard se carga, THE `RunList` SHALL obtener la lista de Runs desde la API y renderizar un elemento por cada Run recibido.
2. THE `RunList` SHALL mostrar para cada Run al menos: el identificador del Run y su estado actual dentro del Ciclo.
3. WHEN el analista selecciona un Run en la `RunList`, THE Dashboard SHALL actualizar el Panel Central y el Panel Derecho para mostrar los datos de ese Run.
4. WHILE la `RunList` espera la respuesta de la API, THE `RunList` SHALL mostrar un indicador de carga visible.
5. IF la API devuelve un error al obtener la lista de Runs, THEN THE `RunList` SHALL mostrar un mensaje de error sin colapsar el resto del Dashboard.

---

### Requisito 3 — Consola en Vivo con Polling

**Historia de usuario:** Como analista de seguridad, quiero ver en tiempo real el log del Agente Atacante y el Agente Defensor, para seguir el progreso del Ciclo sin recargar la página.

#### Criterios de Aceptación

1. WHILE un Run está seleccionado, THE `LiveConsole` SHALL realizar polling al endpoint de log de la API con un intervalo de entre 2 y 3 segundos.
2. THE `LiveConsole` SHALL renderizar las entradas del Agente Atacante con color rojo y las entradas del Agente Defensor con color azul.
3. WHEN llegan nuevas entradas de log, THE `LiveConsole` SHALL desplazarse automáticamente al final del log para mostrar las entradas más recientes.
4. WHILE la `LiveConsole` espera la respuesta de una petición de polling, THE `LiveConsole` SHALL mostrar un indicador de carga sin ocultar las entradas de log ya recibidas.
5. IF la API no responde durante una petición de polling, THEN THE `LiveConsole` SHALL mostrar un aviso de error no intrusivo sin interrumpir el polling siguiente ni colapsar la UI.
6. WHEN el analista cambia a otro Run, THE `LiveConsole` SHALL detener el polling del Run anterior e iniciar uno nuevo para el Run recién seleccionado.

---

### Requisito 4 — Matriz ATT&CK

**Historia de usuario:** Como analista de seguridad, quiero ver qué técnicas MITRE ATT&CK ha ejecutado el Agente Atacante y cuáles ha detectado el Agente Defensor, para entender la cobertura del ejercicio de un vistazo.

#### Criterios de Aceptación

1. WHEN el analista selecciona un Run, THE `AttackMatrix` SHALL obtener el estado de las Técnicas ATT&CK de ese Run desde la API y renderizar una celda por cada técnica recibida.
2. THE `AttackMatrix` SHALL colorear en rojo las celdas cuyo Estado de Técnica sea "ejecutada por el Agente Atacante".
3. THE `AttackMatrix` SHALL colorear en verde las celdas cuyo Estado de Técnica sea "detectada por el Agente Defensor".
4. THE `AttackMatrix` SHALL mostrar en color neutro las celdas cuyo Estado de Técnica sea "sin ejecutar".
5. WHILE un Run está seleccionado, THE `AttackMatrix` SHALL actualizar los estados de las técnicas con el mismo intervalo de polling de la `LiveConsole`.
6. THE `AttackMatrix` SHALL mostrar el identificador de cada técnica (p. ej. T1059) dentro de su celda.

---

### Requisito 5 — Línea de Tiempo del Ataque

**Historia de usuario:** Como analista de seguridad, quiero ver los eventos del ataque ordenados cronológicamente, para comprender la secuencia de acciones ejecutadas durante el Ciclo.

#### Criterios de Aceptación

1. WHEN el analista selecciona un Run, THE `Timeline` SHALL obtener los eventos del Run desde la API y renderizarlos en orden cronológico ascendente.
2. THE `Timeline` SHALL mostrar para cada evento al menos: la marca de tiempo y una descripción del evento.
3. WHEN la API devuelve nuevos eventos en un ciclo de polling, THE `Timeline` SHALL incorporar los nuevos eventos sin borrar los eventos ya visibles.
4. IF la API devuelve un error al obtener la Línea de Tiempo, THEN THE `Timeline` SHALL mostrar un mensaje de error sin colapsar el Panel Derecho.

---

### Requisito 6 — Tarjetas de Recomendación con Aprobar/Rechazar

**Historia de usuario:** Como analista de seguridad, quiero revisar las recomendaciones del Agente Defensor y aprobarlas o rechazarlas con un clic, para controlar qué mitigaciones se aplican al entorno sin recargar la página.

#### Criterios de Aceptación

1. WHEN el analista selecciona un Run, THE `RecommendationCard` SHALL obtener las recomendaciones del Run desde la API y renderizar una tarjeta por cada recomendación recibida.
2. THE `RecommendationCard` SHALL mostrar para cada recomendación al menos: el título, la descripción y los botones Aprobar y Rechazar.
3. WHEN el analista pulsa Aprobar en una `RecommendationCard`, THE Dashboard SHALL llamar al endpoint de aprobación de la API y actualizar el estado de esa tarjeta en la UI para reflejar la aprobación sin recargar la página.
4. WHEN el analista pulsa Rechazar en una `RecommendationCard`, THE Dashboard SHALL llamar al endpoint de rechazo de la API y actualizar el estado de esa tarjeta en la UI para reflejar el rechazo sin recargar la página.
5. WHILE la `RecommendationCard` espera la respuesta de la API tras pulsar Aprobar o Rechazar, THE `RecommendationCard` SHALL deshabilitar ambos botones para evitar envíos duplicados.
6. IF la API devuelve un error al aprobar o rechazar una recomendación, THEN THE `RecommendationCard` SHALL mostrar el error en la propia tarjeta y volver a habilitar los botones.

---

### Requisito 7 — Kill Switch con Confirmación

**Historia de usuario:** Como analista de seguridad, quiero un botón Kill Switch que detenga el Run activo de forma inmediata, con un paso de confirmación previo que evite activaciones accidentales durante el demo.

#### Criterios de Aceptación

1. THE `KillSwitchButton` SHALL estar siempre visible en la parte superior del Panel Izquierdo, independientemente del estado del Ciclo.
2. WHEN el analista pulsa el `KillSwitchButton`, THE Dashboard SHALL mostrar un diálogo de confirmación antes de llamar a la API.
3. WHEN el analista confirma la acción en el diálogo, THE Dashboard SHALL llamar al endpoint de Kill Switch de la API para detener el Run activo.
4. WHEN el analista cancela la acción en el diálogo, THE Dashboard SHALL cerrar el diálogo sin realizar ninguna llamada a la API.
5. WHILE el Dashboard espera la respuesta de la API tras confirmar el Kill Switch, THE `KillSwitchButton` SHALL mostrar un estado de carga y deshabilitar el botón para evitar pulsaciones múltiples.
6. IF la API devuelve un error al ejecutar el Kill Switch, THEN THE Dashboard SHALL mostrar el error en el diálogo o en una notificación visible sin colapsar la UI.

---

### Requisito 8 — Verificación de Evidencia

**Historia de usuario:** Como analista de seguridad, quiero verificar la integridad del Hash de Evidencia de un Run con un clic, para confirmar que los artefactos de evidencia no han sido manipulados.

#### Criterios de Aceptación

1. THE Panel Derecho SHALL mostrar el Hash de Evidencia del Run seleccionado y un botón Verificar junto a él.
2. WHEN el analista pulsa el botón Verificar, THE Dashboard SHALL llamar al endpoint de verificación de hash de la API enviando el identificador del Run.
3. WHEN la API responde que el hash es válido, THE Dashboard SHALL mostrar de forma visualmente destacada que la evidencia es válida (p. ej. icono verde y texto "Válido").
4. WHEN la API responde que el hash está corrupto, THE Dashboard SHALL mostrar de forma visualmente destacada que la evidencia está corrupta (p. ej. icono rojo y texto "Corrupto").
5. WHILE el Dashboard espera la respuesta de la API tras pulsar Verificar, THE Dashboard SHALL deshabilitar el botón Verificar y mostrar un indicador de carga.
6. IF la API devuelve un error al verificar el hash, THEN THE Dashboard SHALL mostrar el error junto al Hash de Evidencia sin colapsar el Panel Derecho.

---

### Requisito 9 — Puntaje Antes/Después

**Historia de usuario:** Como analista de seguridad, quiero ver el puntaje de seguridad antes y después de aplicar las mitigaciones de forma prominente, para evaluar el impacto del ejercicio en un vistazo.

#### Criterios de Aceptación

1. THE Barra Superior SHALL mostrar el `ScoreGauge` con el puntaje antes y el puntaje después del Run seleccionado.
2. WHEN el Run seleccionado tiene ambos puntajes disponibles en la API, THE `ScoreGauge` SHALL actualizar sus valores visibles sin recargar la página.
3. WHILE el Run seleccionado no tiene puntaje disponible, THE `ScoreGauge` SHALL indicar visualmente que el puntaje aún no está disponible (p. ej. con un placeholder o texto "Pendiente").
4. THE `ScoreGauge` SHALL representar el puntaje como una barra o gauge de tamaño grande, legible desde una distancia de proyector.

---

### Requisito 10 — Manejo de Errores de Red

**Historia de usuario:** Como analista de seguridad, quiero que el Dashboard muestre un estado claro cuando la API no responde, para no confundir una pantalla en blanco o un crash con el comportamiento esperado.

#### Criterios de Aceptación

1. IF `client.ts` recibe un error de red o un código de respuesta HTTP 5xx en cualquier petición, THEN THE Dashboard SHALL mostrar un mensaje de error visible en el componente afectado sin colapsar los demás componentes del Dashboard.
2. IF `client.ts` recibe un código de respuesta HTTP 4xx en cualquier petición, THEN THE Dashboard SHALL mostrar en el componente afectado el mensaje de error devuelto por la API o un mensaje genérico comprensible.
3. THE `client.ts` SHALL centralizar el manejo de errores de red de modo que todos los componentes reciban los errores de forma consistente.
4. IF la API no responde dentro de un tiempo de espera razonable definido en `client.ts`, THEN THE Dashboard SHALL tratar la petición como un error de red y aplicar el criterio 1 de este requisito.

---

### Requisito 11 — Responsive para Demo en Proyector/Laptop

**Historia de usuario:** Como analista de seguridad, quiero que el Dashboard se vea correctamente en la pantalla de un proyector o laptop durante el demo, para no tener problemas de visualización durante la presentación.

#### Criterios de Aceptación

1. THE Dashboard SHALL renderizar el layout de tres paneles (Panel Izquierdo, Panel Central, Panel Derecho) con la Barra Superior sin desbordamientos horizontales en resoluciones iguales o mayores a 1280 × 720 píxeles.
2. THE Dashboard SHALL mantener todos los textos, botones y controles legibles y pulsables en resoluciones iguales o mayores a 1280 × 720 píxeles.
3. THE Dashboard SHALL mantener los tres paneles y la Barra Superior simultáneamente visibles en pantalla sin necesidad de desplazamiento horizontal en resoluciones iguales o mayores a 1280 × 720 píxeles.
4. THE Dashboard no requiere optimización para dispositivos móviles con ancho inferior a 768 píxeles.

### Requisito 12 — Chat contextual

**Historia de usuario**. Como analista quiero pedir una explicación del run seleccionado y hacer preguntas de seguimiento en español.

#### Criterios de aceptación

1. El dashboard ofrecerá un chat accesible por teclado y deshabilitará el envío sin run, con pregunta vacía o demasiado larga, o mientras espera respuesta.
2. Mostrará pregunta, estado de carga, respuesta en texto plano y errores recuperables. Avisará de que el chat puede usar un proveedor externo y pedirá evitar secretos.
3. El historial vivirá en memoria. Al cambiar de run se borrará y se descartarán respuestas tardías. El cambio de vista conservará la conversación del mismo run.
4. Con `VITE_MOCK=1` las respuestas estarán marcadas como simuladas y funcionarán sin red ni credenciales reales.

### Requisito 13 — CLI web de solo lectura

1. El operador podrá usar exactamente `help`, `status`, `timeline`, `recommendations`, `score` y `ask <pregunta>`. Solo `help` funcionará sin selección.
2. Los comandos de consulta mostrarán resultados del run seleccionado sin usar IA. Un puntaje pendiente se indicará como tal. Solo `ask` compartirá el historial y servicio del chat.
3. Un comando desconocido, argumentos sobrantes o `ask` vacío mostrarán ayuda sin solicitudes de red. La CLI nunca ejecutará scripts, acciones de escritura ni respuestas del modelo.
4. La consola en vivo y su polling seguirán disponibles. La nueva interfaz respetará el layout de R11 y el manejo de errores de R10.
