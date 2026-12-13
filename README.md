<div align="center">

# Kintsugi Defender · Dashboard

**Mira en vivo cómo un agente ataca, cómo otro investiga, y decide qué se repara.**

Hackathon AWS desde Cero · Código Facilito + AWS · diciembre 2026

[Backend](https://github.com/Juanescuaran2041/Kintsugi-defender-backend) · [Plan de trabajo](.kiro/specs/kintsugi-defender-dashboard/tasks.md) · [Guía visual](.kiro/steering/ui.md)

</div>

## Demo

| | |
|---|---|
| 🎬 **Video (máx. 5 min):** | _pendiente_ |
| 🌐 **Demo en línea:** | _pendiente_ |

![Prediseño del dashboard](docs/img/prototipo.png)

_Prediseño con datos inventados. No es la aplicación terminada: falta añadir las decisiones del atacante y el veredicto._

📷 **Captura de la aplicación real:** _pendiente_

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
| Pantallas | ⏳ Pendiente |
| Despliegue en S3 + CloudFront | ⏳ Pendiente |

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

## Equipo

<table>
  <tr>
    <td align="center"><a href="https://github.com/Juanescuaran2041"><img src="https://github.com/Juanescuaran2041.png" width="96" alt=""><br><b>Juanescuaran2041</b></a></td>
    <td align="center"><a href="https://github.com/Josuram-xd"><img src="https://github.com/Josuram-xd.png" width="96" alt=""><br><b>Joseph Herrera C</b></a></td>
    <td align="center"><a href="https://github.com/JD-ACUR"><img src="https://github.com/JD-ACUR.png" width="96" alt=""><br><b>Juan David Acosta Urbano</b></a></td>
  </tr>
</table>
