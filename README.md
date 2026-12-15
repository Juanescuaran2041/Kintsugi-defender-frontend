<div align="center">

# Kintsugi Defender · Dashboard

**Mira en vivo cómo un agente ataca, cómo otro investiga, y decide qué se repara.**

Hackathon AWS desde Cero · Código Facilito + AWS · diciembre 2026

[Backend](https://github.com/Juanescuaran2041/Kintsugi-defender-backend) · [Plan de trabajo](.kiro/specs/kintsugi-defender-dashboard/tasks.md) · [Guía visual](.kiro/steering/ui.md)

</div>

## Predicción para la próxima revisión

En la [demo](https://d2bn37jax1bgvb.cloudfront.net), ingresa el token de operador y abre **Predecir riesgo**. No necesitas iniciar un ejercicio. Indica el porcentaje de cuentas con verificación en dos pasos, el porcentaje de recursos sin cifrar y la antigüedad en días de la clave más antigua. Pulsa **Calcular y recomendar**.

Ejemplo educativo con datos sintéticos. Con valores de 60 %, 25 % y 120 días, el modelo estima un 23,5 % de probabilidad de que la próxima revisión requiera correcciones. Cambia los valores a 95 %, 5 % y 30 días para comparar escenarios. La estimación baja al 3,4 %. La diferencia describe el comportamiento del modelo. No mide el efecto causal de una intervención ni la probabilidad de sufrir un ataque.

La predicción requiere la API real. Con `VITE_MOCK=1` el panel explica esta limitación y desactiva el cálculo. Consulta el [modelo y sus límites](https://github.com/Juanescuaran2041/Kintsugi-defender-backend/blob/main/docs/prediccion.md).

## Demo

| | |
|---|---|
| 🎬 **Video (máx. 5 min):** | _pendiente_ |
| 🌐 **Demo en línea:** | <https://d2bn37jax1bgvb.cloudfront.net> (pide el token de operador) |

![Prediseño del dashboard](docs/img/prototipo.png)

_Prediseño con datos inventados. No es la aplicación terminada: falta añadir las decisiones del atacante y el veredicto._

![Aplicación desplegada tras un run completo en replay](docs/img/app.png)

_Aplicación real contra la API desplegada, modo replay._

## Qué muestra

```mermaid
flowchart LR
    A[Atacar] --> B[Investigar] --> C[Recomendar] --> D{Aprobación humana}
    D --> E[Aplicar] --> F[Reatacar] --> G[Puntaje antes / después]
```

- Las decisiones del atacante: qué vio, por qué decidió, qué hizo y qué pasó.
- La cadena de técnicas MITRE ATT&CK, con el resultado antes y después.
- La línea de tiempo y el veredicto del defensor.
- Las recomendaciones, para aprobar o rechazar.
- El puntaje y la verificación de la evidencia.

## Estado

| Parte | Estado |
|---|---|
| Base: cliente, backend simulado, estado y layout | ✅ Lista |
| Pantallas | ✅ Lista |
| Despliegue en S3 + CloudFront | ✅ Lista |

## Desarrollo

React, TypeScript, Vite y Tailwind CSS. En PowerShell:

```powershell
npm ci
Copy-Item .env.example .env.local   # pon VITE_MOCK=1 para trabajar sin backend
npm run dev
```

| Variable | Para qué |
|---|---|
| `VITE_API_BASE_URL` | URL de la API |
| `VITE_MOCK` | `1` usa datos simulados |

Antes de cada commit: `npm run lint && npm run build && npm test`

El token de operador se escribe en la propia aplicación; nunca va en el código ni en el build.

## Chat y CLI web

Selecciona un run y abre Chat o CLI en el panel central. El chat y `ask` comparten los tres últimos intercambios completos. Al cambiar de ejecución se descarta la conversación. Evita introducir secretos.

| Comando | Resultado |
|---|---|
| `help` | Ayuda local, incluso sin run |
| `status` | Último estado recibido por el dashboard |
| `timeline` | Eventos registrados |
| `recommendations` | Recomendaciones y decisiones |
| `score` | Puntaje inicial y final |
| `ask ¿Qué cambió?` | Pregunta al asistente |

Con `VITE_MOCK=1` las respuestas se calculan localmente. Para el chat real se requiere `POST /runs/{runId}/chat` en la API configurada. El cliente envía `{"message":"¿Qué cambió?","history":[]}` y espera `{"answer":"..."}`. Cada par de historial incluye mensajes con `role` (`user`, `assistant`) y `content`. Los resultados de los otros comandos quedan fuera del historial.

## Despliegue

El sitio (S3 privado + CloudFront) lo crea el stack CDK del backend:

```powershell
$env:VITE_API_BASE_URL = "<salida ApiUrl del stack>"
npm run build
cd ..\Kintsugi-defender-backend
npx aws-cdk@2 deploy -c web_dist=..\Kintsugi-defender-frontend\dist
```

El ciclo Purple Team: **Nuevo run** → mirar al atacante → aprobar o rechazar cada recomendación → ver el reataque y el puntaje → **Verificar integridad** de la evidencia.

## Equipo

<table>
  <tr>
    <td align="center"><a href="https://github.com/Juanescuaran2041"><img src="https://github.com/Juanescuaran2041.png" width="96" alt=""><br><b>Juanescuaran2041</b></a></td>
    <td align="center"><a href="https://github.com/Josuram-xd"><img src="https://github.com/Josuram-xd.png" width="96" alt=""><br><b>Joseph Herrera C</b></a></td>
    <td align="center"><a href="https://github.com/JD-ACUR"><img src="https://github.com/JD-ACUR.png" width="96" alt=""><br><b>Juan David Acosta Urbano</b></a></td>
  </tr>
</table>
