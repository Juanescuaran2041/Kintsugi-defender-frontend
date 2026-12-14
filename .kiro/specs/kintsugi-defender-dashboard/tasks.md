# Implementation Plan: Kintsugi Defender Dashboard

## Overview

El contrato de la API ya está fijado en `design.md`, así que el dashboard **no espera al backend**: cada componente se construye una sola vez contra el cliente real, y un modo mock (`VITE_MOCK=1`) simula la progresión de un run. `R#` = requirement.

| Grupo | Contenido | Depende de | Paralelo con |
|---|---|---|---|
| F0 | Base: Tailwind, tipos, cliente + mock, contexto, layout | — | Backend entero |
| F1 | Panel izquierdo y barra superior | F0 | F2, F3 |
| F2 | Panel central | F0 | F1, F3 |
| F3 | Panel derecho | F0 | F1, F2 |
| F4 | Integración y pulido | F1–F3 | Backend G4 |
| F5 | Build, despliegue y README | F4, API desplegada (backend G5) | — |
| F7 | Chat y CLI web | F0, contrato G8 | Backend G8 |

**Reparto sugerido:** una persona hace F0 y luego F1–F3 en cualquier orden; con dos, una toma F1 + F2 y otra F3.

**Convenciones:** una rama por grupo; un commit por tarea, Conventional Commits en inglés con sufijo `[x.y]`, marcando `[x]` en ese mismo commit. `npm run lint`, `npm run build` y `npm test` deben pasar antes de cada commit.

## Decisiones (prevalecen sobre design.md y requirements.md)

| # | Decisión |
|---|---|
| D1 | **Solo existen los endpoints de design.md.** No hay lista de runs, logs, técnicas ni eventos: los runs se guardan en `localStorage`, la consola se deriva del estado y la matriz de `tecnicas` en la respuesta de status (`[{id, inicial, reataque, explicacion}]`, backend D15), no de la timeline. |
| D2 | **Tailwind v4**: plugin `@tailwindcss/vite`, `@import "tailwindcss"` y colores en `@theme`. Sin `tailwind.config.ts`, PostCSS ni directivas `@tailwind`. |
| D3 | El interceptor conserva `status` y el cuerpo del error. El de design.md los descarta y rompería `EVIDENCE_TAMPERED` (hashes) y `SCORE_NOT_READY`. |
| D4 | Sin `VITE_API_BASE_URL` (y sin mock), el cliente rechaza las peticiones sin enviarlas (R1.2). |
| D5 | El operador escribe su token en la barra superior; se guarda en `sessionStorage` y se envía como `Authorization: Bearer`. Nunca va en el build. |
| D6 | Un solo polling de estado, en `DashboardContext`, compartido por consola, lista y barra. Sigue aunque falle (R3.5). |
| D7 | El hash de evidencia se muestra **después** de verificar: ningún endpoint lo devuelve antes (ajusta R8.1). |
| D8 | El "título" de una recomendación es `descripcion` (ajusta R6.2). La lista de runs sale de `localStorage` (ajusta R2.1). |
| D9 | Estados válidos: los diez de `RunStatus`. No existen `running` ni `stopped`. |
| D10 | `.kiro/steering/ui.md` y `design/prototype.html` prevalecen sobre **todo** lo visual de design.md y requirements.md: colores, textos, mayúsculas, animación, medidas y pestañas. |
| D11 | El status trae `decisiones` (bitácora del atacante: `paso, fase, observacion, razonamiento, tecnica_propuesta, aceptada, motivo_rechazo, origen, resultado, timestamp`) y `veredicto` (`resultado, severidad, resumen, tecnicas, evidencia_event_ids`) o `null` (backend D20–D22). La consola muestra **las decisiones**: qué vio, por qué decidió, qué hizo y qué pasó, incluidas las rechazadas. |

## Tasks

## F0 — Base

- [x] 0.1 Limpiar la plantilla de Vite, instalar Tailwind v4 y Vitest (`npm test`), definir el tema (D2) — _R11_
- [x] 0.2 `src/types/api-types.ts` según design.md, más `tecnicas` en el status (D1) — _R2–R9_
- [x] 0.3 `src/api/client.ts` según design.md con D3, D4, D5; `.env.example` con `VITE_API_BASE_URL` y `VITE_MOCK` — _R1, R10_
- [x] 0.4 `src/api/mock.ts`: un run que recorre todos los estados, con timeline, recomendaciones, evidencia y puntaje — _design: API Contract_
- [x] 0.5 `DashboardContext` + `usePolling` con cleanup (D6) — _R2, R3_
- [x] 0.6 Layout de tres paneles + barra superior (grid 240px / 1fr / 320px) — _R11_
- [x] 0.7 Tipos y mock de `decisiones` y `veredicto`, con una propuesta rechazada de ejemplo (D11) — _R3_

## F1 — Panel izquierdo y barra superior

- [x] 1.1 `RunList` + `RunListItem` + botón "New Run" (`live`/`replay`), persistencia en `localStorage` — _R2_
- [x] 1.2 `KillSwitchButton` con confirmación, carga y error — _R7_
- [x] 1.3 `ScoreGauge` con "PENDING" y campo de token de operador (D5) — _R9_

## F2 — Panel central

- [x] 2.1 `LiveConsole`: decisiones del atacante (observación, razón, acción, resultado; rechazadas y fallback marcadas) y cambios de estado del defensor, colores, autoscroll (test de la derivación) — _R3_
- [x] 2.2 `AttackMatrix`: cinco técnicas, resultado inicial → reataque desde `tecnicas` (test del mapeo) — _R4_

## F3 — Panel derecho

- [x] 3.1 `Timeline`: merge por `hallazgo_id`, orden ascendente (test del merge) — _R5_
- [x] 3.2 `RecommendationCard`: aprobar/rechazar, reversión si falla, mostrar `cambio_concreto` para decidir — _R6_
- [x] 3.4 `Verdict`: veredicto del defensor con severidad y sus eventos de evidencia (D11) — _R3_
- [x] 3.3 `EvidenceVerifier`: válido, alterado y error (D7) — _R8_

## F4 — Integración y pulido

- [x] 4.1 Probar contra la API real en `replay`, incluida API caída y token incorrecto — _R10_
- [x] 4.2 Pulido según `ui.md` y comprobación a 1280×720 y 1920 px — _R11_

## F5 — Despliegue

- [x] 5.1 `npm run build`, verificar que no hay URLs ni tokens fijos en el código — _R1_
- [x] 5.2 S3 **privado** + CloudFront con OAC, 403/404 → `index.html` (pedir confirmación antes de crear) — _R1, R11_
- [x] 5.3 README: variables, comandos, despliegue y ciclo Purple Team — _R1_

## F7 — Chat y CLI web

- [ ] 7.1 Definir tipos, `askRun` y respuesta simulada por run. Probar el contrato, 404 y error del proveedor con Vitest. _R12.2, R12.4_
- [ ] 7.2 Implementar `useChat` y el formulario. Cubrir tres pares de historial, bloqueo de duplicados, cambio de run con respuesta tardía y reintento. _R12.1–R12.3_
- [ ] 7.3 Crear el parser de los seis comandos y probar cada entrada, argumentos incorrectos y comandos desconocidos sin red. _R13.1–R13.3_
- [ ] 7.4 Integrar las vistas con la consola actual, compartir `ask` y chat, verificar teclado, polling único y puntaje pendiente a 1280 × 720. _R12, R13_
- [ ] 7.5 Ejecutar lint, build y tests. Ensayar en mock y, tras G8, contrastar las lecturas con la API autenticada en un run existente. Documentar los comandos en el README. _R12, R13_

## Opcionales

- [ ]* 6.1 Tests de componentes para las propiedades de design.md — _design: Correctness Properties_

## Task Dependency Graph

```json
{
  "waves": [
    { "wave": 1, "tasks": ["0.1"] },
    { "wave": 2, "tasks": ["0.2"] },
    { "wave": 3, "tasks": ["0.3", "0.4"] },
    { "wave": 4, "tasks": ["0.5", "0.6"] },
    { "wave": 5, "tasks": ["1.1", "1.2", "1.3", "2.1", "2.2", "3.1", "3.2", "3.3", "3.4"] },
    { "wave": 6, "tasks": ["4.1", "4.2"] },
    { "wave": 7, "tasks": ["5.1"] },
    { "wave": 8, "tasks": ["5.2", "5.3"] },
    { "wave": 9, "tasks": ["6.1"] },
    { "wave": 10, "tasks": ["7.1", "7.3"] },
    { "wave": 11, "tasks": ["7.2"] },
    { "wave": 12, "tasks": ["7.4"] },
    { "wave": 13, "tasks": ["7.5"] }
  ]
}
```
