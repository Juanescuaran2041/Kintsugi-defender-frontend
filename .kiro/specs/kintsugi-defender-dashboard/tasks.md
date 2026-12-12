# Implementation Plan: Kintsugi Defender Dashboard

## Overview

Plan de implementación de 4 días para el dashboard SPA del sistema Purple Team. Sigue la progresión: fundamentos y layout mock → conexión a API real (runs, consola) → componentes complejos (ATT&CK, recomendaciones, puntaje) → verificación de evidencia, errores, pulido visual y despliegue S3 + CloudFront.

## Task Dependency Graph

```json
{
  "waves": [
    {
      "wave": 1,
      "tasks": ["1", "2", "3", "4", "5", "6", "7"],
      "description": "Fundamentos: estructura, Tailwind, cliente Axios, tipos, hooks, contexto y layout mock"
    },
    {
      "wave": 2,
      "tasks": ["8"],
      "description": "Componentes básicos con datos mock"
    },
    {
      "wave": 3,
      "tasks": ["9", "10", "11", "12", "13"],
      "description": "Conexión a API real: runs y consola en vivo"
    },
    {
      "wave": 4,
      "tasks": ["14", "15", "16", "17", "18", "19", "20", "21"],
      "description": "Matriz ATT&CK, línea de tiempo, recomendaciones y puntaje"
    },
    {
      "wave": 5,
      "tasks": ["22", "23", "24", "25", "26", "27", "28"],
      "description": "Verificación de evidencia, errores, pulido visual y despliegue"
    }
  ]
}
```

## Tasks

## Día 1 — Fundamentos: estructura, cliente, tipos y layout mock

- [ ] 1. Inicializar estructura de carpetas del proyecto
  - Crear `src/components/`, `src/api/`, `src/types/`, `src/hooks/` si no existen.
  - Verificar que `index.html` y `main.tsx` apuntan correctamente al árbol de la app.
  - _Requisito:_ R1

- [ ] 2. Instalar y configurar Tailwind CSS
  - Instalar `tailwindcss`, `postcss` y `autoprefixer` como devDependencies.
  - Generar `tailwind.config.ts` con la paleta personalizada `terminal-*` definida en el diseño.
  - Añadir las directivas `@tailwind` a `src/index.css`.
  - Verificar dark mode base con `darkMode: 'class'` o `'media'` según convenga.
  - _Requisito:_ R11

- [ ] 3. Instalar Axios y crear cliente HTTP centralizado
  - Instalar `axios`.
  - Implementar `src/api/client.ts`: leer `import.meta.env.VITE_API_BASE_URL`, lanzar error descriptivo si no está definida, y exportar una instancia de Axios con la `baseURL` configurada.
  - Añadir interceptor de respuesta para logging de errores en consola.
  - Crear `.env.example` con `VITE_API_BASE_URL=http://localhost:8000`.
  - _Requisito:_ R1

- [ ] 4. Definir tipos de API en `src/types/api-types.ts`
  - Implementar todos los tipos provisionales definidos en `design.md`: `Run`, `RunStatus`, `LogEntry`, `AgentRole`, `AttackTechnique`, `TechniqueStatus`, `TimelineEvent`, `EventType`, `Recommendation`, `RecommendationStatus`, `Severity`, `EvidenceVerificationResponse`, `EvidenceVerificationResult`, `ScoreData`, `ApiListResponse<T>`, `ApiErrorResponse`.
  - _Requisito:_ R2, R3, R4, R5, R6, R8, R9

- [ ] 5. Implementar hook `usePolling`
  - Crear `src/hooks/usePolling.ts`.
  - El hook recibe `fetcher`, `intervalMs` y `enabled`; retorna `{ data, error, loading, retry }`.
  - Implementar lógica de fallo consecutivo: si `failCount >= 3`, pausar el intervalo y exponer `retry()`.
  - Garantizar cleanup con `clearInterval` en el return del `useEffect`.
  - _Requisito:_ R3, R10

- [ ] 6. Implementar `RunContext` con Context API
  - Crear `src/context/RunContext.tsx` con `selectedRunId`, `runs`, `setRuns`, `selectRun`.
  - Envolver `App.tsx` con el provider.
  - _Requisito:_ R2

- [ ] 7. Crear layout de 3 paneles en `App.tsx`
  - Implementar estructura `TopBar` + `LeftPanel` + `CenterPanel` + `RightPanel` con Tailwind CSS.
  - Usar datos mock locales (arrays hardcodeados) para todos los paneles; sin llamadas a API aún.
  - Verificar que el layout se ve correctamente a 1280×720 px sin overflow.
  - _Requisito:_ R11

- [ ] 8. Crear componentes básicos con datos mock
  - `KillSwitchButton`: botón rojo con texto "KILL SWITCH", diálogo de confirmación nativo, sin lógica de API aún.
  - `RunList` + `RunListItem`: lista de runs mock con estados y colores.
  - `ScoreGauge`: barra de puntaje antes/después con valores hardcodeados.
  - `LiveConsole`: área de terminal con mensajes mock en rojo/azul/gris.
  - `AttackMatrix`: cuadrícula de técnicas ATT&CK con estados mock.
  - `Timeline` + `TimelineEvent`: lista cronológica con eventos mock.
  - `RecommendationCard`: tarjeta con botones Aprobar/Rechazar (sin handlers aún).
  - `EvidenceVerifier`: muestra hash y botón Verificar (sin handler aún).
  - _Requisito:_ R2, R3, R4, R5, R6, R7, R8, R9

---

## Día 2 — Conexión a API real: runs y consola en vivo

- [ ] 9. Implementar funciones de API para runs
  - Crear `src/api/runs.ts` con:
    - `getRuns(): Promise<Run[]>`
    - `getRun(id: string): Promise<Run>`
    - `killRun(id: string): Promise<void>`
  - Usar el cliente Axios centralizado.
  - _Requisito:_ R2, R7

- [ ] 10. Conectar `RunList` a la API real
  - Reemplazar datos mock por llamada a `getRuns()` al montar el componente.
  - Implementar estado de carga y estado de error localizados en `RunList`.
  - Ordenar runs del más reciente al más antiguo.
  - Al seleccionar un run, actualizar `RunContext`.
  - _Requisito:_ R2, R10

- [ ] 11. Implementar función de API para logs
  - Crear `src/api/logs.ts` con `getLogs(runId: string, since?: string): Promise<LogEntry[]>`.
  - Incluir parámetro `since` para polling incremental (evitar re-fetch de mensajes ya recibidos).
  - _Requisito:_ R3

- [ ] 12. Conectar `LiveConsole` a la API real con polling
  - Usar `usePolling` con `intervalMs = 2500` y `enabled = run.status === 'running' || run.status === 'awaiting_approval'`.
  - Implementar lógica append-only: agregar sólo mensajes nuevos al array de estado.
  - Scroll automático al último mensaje con `useRef` + `scrollIntoView`.
  - Mostrar indicador de carga y estado de error localizados.
  - _Requisito:_ R3, R10

- [ ] 13. Conectar `KillSwitchButton` a la API real
  - Al confirmar el diálogo, llamar `killRun(selectedRunId)`.
  - Actualizar estado del run en `RunContext` tras respuesta exitosa.
  - Deshabilitar el botón mientras la llamada está en curso.
  - _Requisito:_ R7

---

## Día 3 — Matriz ATT&CK, línea de tiempo, recomendaciones y puntaje

- [ ] 14. Implementar función de API para técnicas ATT&CK
  - Crear `src/api/techniques.ts` con `getTechniques(runId: string): Promise<AttackTechnique[]>`.
  - _Requisito:_ R4

- [ ] 15. Conectar `AttackMatrix` a la API real con polling
  - Usar `usePolling` vinculado al run activo.
  - Mapear `TechniqueStatus` a colores: `not_executed` → gris, `executed` → rojo, `detected` → verde.
  - _Requisito:_ R4

- [ ] 16. Implementar función de API para eventos de línea de tiempo
  - Crear `src/api/events.ts` con `getEvents(runId: string): Promise<TimelineEvent[]>`.
  - _Requisito:_ R5

- [ ] 17. Conectar `Timeline` a la API real
  - Cargar eventos al seleccionar un run y actualizar en sincronía con el polling del run activo.
  - Mostrar mensaje de estado vacío si no hay eventos.
  - Ordenar cronológicamente de más antiguo a más reciente.
  - _Requisito:_ R5, R10

- [ ] 18. Implementar funciones de API para recomendaciones
  - Crear `src/api/recommendations.ts` con:
    - `getRecommendations(runId: string): Promise<Recommendation[]>`
    - `approveRecommendation(runId: string, recId: string): Promise<Recommendation>`
    - `rejectRecommendation(runId: string, recId: string): Promise<Recommendation>`
  - _Requisito:_ R6

- [ ] 19. Conectar `RecommendationCard` a la API real
  - Cargar recomendaciones al seleccionar un run.
  - Implementar handlers `onApprove` y `onReject`:
    - Deshabilitar botones mientras la llamada está en curso.
    - Actualizar estado de la tarjeta localmente tras respuesta exitosa.
    - Mostrar error en la tarjeta y rehabilitar botones si falla.
  - _Requisito:_ R6, R10

- [ ] 20. Implementar función de API para puntaje
  - Crear `src/api/score.ts` con `getScore(runId: string): Promise<ScoreData>`.
  - _Requisito:_ R9

- [ ] 21. Conectar `ScoreGauge` a la API real
  - Cargar puntaje del run seleccionado y actualizar en polling.
  - Mostrar `scoreBefore`, `scoreAfter` (o "pendiente" si no hay) y los valores numéricos.
  - _Requisito:_ R9

---

## Día 4 — Verificación de evidencia, errores, pulido visual y despliegue

- [ ] 22. Implementar función de API para verificación de evidencia
  - Crear `src/api/evidence.ts` con `verifyEvidence(runId: string): Promise<EvidenceVerificationResponse>`.
  - _Requisito:_ R8

- [ ] 23. Conectar `EvidenceVerifier` a la API real
  - Al clic en "Verificar", llamar `verifyEvidence(runId)`.
  - Mostrar resultado: indicador verde "Evidencia válida" o rojo "Evidencia corrupta".
  - Deshabilitar botón y mostrar estado de carga mientras la llamada está en curso.
  - _Requisito:_ R8

- [ ] 24. Pulir manejo de errores de red en toda la app
  - Revisar cada componente con llamadas HTTP: verificar que retiene el último valor válido en error.
  - Verificar que el polling se pausa tras 3 fallos consecutivos y muestra "Reintentar".
  - Registrar errores en consola con suficiente detalle.
  - Testear desconectando la API manualmente para confirmar comportamiento.
  - _Requisito:_ R10

- [ ] 25. Pulido visual y estética terminal
  - Revisar paleta `terminal-*` en todos los componentes.
  - Ajustar tipografía: `font-mono` en `LiveConsole`, hashes e IDs; `font-sans` en el resto.
  - Añadir animación `animate-pulse` a badges de runs con estado `running`.
  - Verificar que la UI se ve correctamente a 1280×720 px y a 1920 px.
  - Añadir aviso de resolución mínima para ventanas < 1280 px si fuera necesario.
  - _Requisito:_ R11

- [ ] 26. Configurar build de producción y verificar variables de entorno
  - Crear `.env.production` con la `VITE_API_BASE_URL` real del backend desplegado.
  - Ejecutar `npm run build` y verificar que el bundle en `dist/` carga correctamente.
  - Confirmar que no hay URLs hardcodeadas en el bundle generado.
  - _Requisito:_ R1

- [ ] 27. Desplegar en S3 + CloudFront
  - Crear bucket S3 con hosting estático habilitado y política de acceso público adecuada.
  - Subir el contenido de `dist/` al bucket S3.
  - Configurar distribución CloudFront apuntando al bucket S3 como origen.
  - Configurar error pages en CloudFront para redirigir 404 a `index.html` (SPA routing).
  - Verificar que la URL de CloudFront carga el dashboard correctamente.
  - _Requisito:_ R1, R11

- [ ] 28. Actualizar README con instrucciones de desarrollo y despliegue
  - Documentar variables de entorno requeridas.
  - Documentar comandos de desarrollo (`npm run dev`) y build (`npm run build`).
  - Documentar pasos de despliegue en S3 + CloudFront.
  - Añadir descripción del ciclo Purple Team y los agentes.
  - _Requisito:_ R1

## Notes

- Los tipos en `api-types.ts` son **provisionales**; cuando el backend entregue el contrato real de la API, actualizar los tipos y los adaptadores en `src/api/`.
- No se usa Redux ni Zustand; toda la gestión de estado es local o mediante `RunContext`.
- Para el demo, priorizar que el ciclo sea visualmente claro. No sobre-optimizar rendimiento.
- El polling se activa sólo cuando el run está en estado `running` o `awaiting_approval`; en estados terminales (`completed`, `failed`, `stopped`) no hay polling activo.
- El despliegue asume que el backend ya está disponible en la URL configurada en `VITE_API_BASE_URL`.
