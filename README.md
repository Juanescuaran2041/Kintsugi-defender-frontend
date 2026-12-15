<h1 align="center"><img src="docs/img/banner.svg" width="100%" alt="Kintsugi Defender · Panel en React"></h1>

<p align="center">
  <a href="https://youtu.be/Z9U5AupdG0E"><strong>Ver video en YouTube</strong></a> ·
  <a href="https://d2bn37jax1bgvb.cloudfront.net"><strong>Abrir la demo</strong></a> ·
  <a href="https://github.com/Juanescuaran2041/Kintsugi-defender-backend">Repositorio del backend</a> ·
  <a href="#equipo-de-desarrollo">Equipo</a>
</p>

**Kintsugi Defender** es un asistente de seguridad en AWS. Estima si la próxima revisión requerirá correcciones, recomienda qué revisar primero y permite comprobar el resultado de los cambios en un laboratorio con recursos de prueba.

Este repositorio contiene el panel en React y TypeScript. Permite comparar escenarios, consultar al asistente y revisar la evidencia que respalda cada recomendación.

## Por qué lo desarrollamos

Una probabilidad por sí sola deja dos preguntas abiertas. ¿Qué debería hacer el equipo primero? ¿Cómo sabrá si la corrección funcionó? Diseñamos el panel para que una persona pueda responderlas sin interpretar registros de AWS ni escribir consultas.

Si solo el 60 % de las cuentas tiene verificación en dos pasos, el asistente puede recomendar que el responsable de accesos complete la activación y confirme la cobertura.

El nombre viene del *kintsugi*, la técnica japonesa que deja a la vista la reparación de una pieza de cerámica. En el laboratorio, el equipo conserva la evidencia de lo que cambió y compara los resultados antes y después de cada ejercicio.

## Cómo probar la predicción

1. Abre la [aplicación](https://d2bn37jax1bgvb.cloudfront.net) e ingresa el token de operador. También puedes [ver la demostración en video](https://youtu.be/Z9U5AupdG0E) sin token.
2. Elige **Predecir riesgo** y pulsa **Calcular y recomendar**. Esta consulta funciona sin iniciar un ejercicio.
3. Cambia los tres indicadores y compara el resultado con el segundo ejemplo.

| Indicador | Escenario A | Escenario B |
|---|---:|---:|
| Cuentas con verificación en dos pasos | 60 % | 95 % |
| Recursos sin cifrar | 25 % | 5 % |
| Antigüedad de la clave más antigua | 120 días | 30 días |
| **Probabilidad de requerir correcciones** | **23,5 %** | **3,4 %** |

El modelo usa **datos sintéticos**. Entrenamos con 4.000 ejemplos y medimos un 72,1 % de exactitud en otros 1.000, frente al 53,3 % al elegir siempre la clase mayoritaria. La estimación describe el escenario ingresado. No mide la probabilidad de sufrir un ataque ni sustituye una auditoría real. [Método, métricas y límites del modelo](https://github.com/Juanescuaran2041/Kintsugi-defender-backend/blob/main/docs/prediccion.md).

La predicción requiere la API real. Con `VITE_MOCK=1`, el panel muestra datos de ejemplo y desactiva el cálculo.

## El laboratorio en el panel

![Panel de Kintsugi Defender con la línea de tiempo, las recomendaciones y el puntaje de defensa de 38 a 98](docs/img/app.png)

En este ejercicio de **replay**, el puntaje de defensa pasó de 38 a 98 sobre 100. Ese puntaje resume los resultados del ejercicio y se calcula por separado de la predicción anterior.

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

## Infraestructura en AWS

```mermaid
flowchart TB
    S3["Amazon S3 · sitio privado"] --> CF["Amazon CloudFront"]
    CF --> UI["Panel de React en el navegador"]
    UI --> GW["Amazon API Gateway"]
    GW --> API["AWS Lambda · API en Python"]
    ML["Amazon SageMaker Processing"] -.->|Coeficientes del modelo| API
    API -->|Explicación y chat| AI["Amazon Bedrock · Nova Lite"]
    API -->|Ejercicio del laboratorio| SF["AWS Step Functions"]
    SF --> FN["AWS Lambda · tareas"]
    FN -->|Análisis| AI
    CT["AWS CloudTrail"] --> LOG["Amazon S3 · registros"]
    LOG --> ATH["Amazon Athena y AWS Glue"]
    ATH -->|Eventos del ejercicio| FN
    FN --> DB["Amazon DynamoDB · resultados"]
    FN --> EV["Amazon S3 Object Lock · evidencias"]
    API -->|Consulta| DB
```

**Predicción.** Entrenamos una regresión logística en un trabajo temporal de Amazon SageMaker Processing. AWS Lambda usa los coeficientes del modelo para calcular la probabilidad. Después compara qué ocurriría al mejorar cada indicador por separado y recomienda el cambio con mayor reducción estimada. Amazon Nova Lite explica el motivo en español mediante Bedrock. Si la explicación falla, el panel sigue mostrando la estimación y el siguiente paso.

**Laboratorio.** AWS Step Functions coordina el ejercicio y espera la decisión del operador antes de aplicar correcciones. En `live`, Athena consulta los eventos de CloudTrail del ejercicio. En `replay`, consulta registros grabados en S3. Ambos modos pueden realizar operaciones en la cuenta de laboratorio.

**Despliegue.** AWS CDK define la infraestructura de la aplicación y CloudFormation la publica. El navegador recibe el panel desde CloudFront y envía sus consultas a API Gateway. La API valida el token de operador con AWS Secrets Manager. El jurado puede usar el panel sin credenciales de AWS.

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
$env:VITE_MOCK = "0"
npm run build
cd ..\Kintsugi-defender-backend
npx aws-cdk@2 deploy -c web_dist=..\Kintsugi-defender-frontend\dist
```

## Documentación

[Plan de trabajo](.kiro/specs/kintsugi-defender-dashboard/tasks.md) · [Guía visual](.kiro/steering/ui.md) · [Arquitectura del backend](https://github.com/Juanescuaran2041/Kintsugi-defender-backend#infraestructura-en-aws)

## Equipo de desarrollo

<table>
  <tr>
    <td align="center" width="33%"><a href="https://github.com/Juanescuaran2041"><img src="https://github.com/Juanescuaran2041.png?size=160" width="80" alt=""><br><strong>Juan Esteban Cuaran</strong><br>@jn-cipher</a></td>
    <td align="center" width="33%"><a href="https://github.com/josuram"><img src="https://github.com/josuram.png?size=160" width="80" alt=""><br><strong>Joseph Herrera Cajigas</strong><br>@josuram</a></td>
    <td align="center" width="33%"><a href="https://github.com/JuanAcostaACE"><img src="https://github.com/JuanAcostaACE.png?size=160" width="80" alt=""><br><strong>Juan David Acosta Urbano</strong><br>@JuanAcostaACE</a></td>
  </tr>
</table>

<p align="center">Hackathon AWS desde Cero · Código Facilito y AWS · diciembre de 2026</p>
