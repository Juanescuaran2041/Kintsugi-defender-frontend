import { useDashboard } from '../context/dashboard'
import type { Veredicto } from '../types/api-types'

/**
 * Panel derecho: veredicto del defensor con severidad y sus eventos de evidencia (R3, D11).
 */
export function Verdict() {
  const { state } = useDashboard()
  const { selectedRunId, runStatusCache } = state
  const status = runStatusCache[selectedRunId ?? '']
  const veredicto: Veredicto | null = status?.veredicto ?? null

  const severidadColor: Record<string, string> = {
    alta: 'text-error',
    media: 'text-attack',
    baja: 'text-ok',
  }

  if (!selectedRunId) {
    return (
      <div className="px-4 py-2 border-b border-line bg-sidebar">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-muted" />
          <span className="text-ink-2">Selecciona un run</span>
        </div>
      </div>
    )
  }

  if (!veredicto) {
    return (
      <section className="flex flex-col h-full border border-line rounded-lg bg-sidebar">
        <div className="flex items-center justify-between border-b border-line bg-sidebar px-4 py-2">
          <h2 className="text-[12px] font-semibold">Veredicto</h2>
        </div>
        <div className="flex-1 p-4 flex flex-col items-center justify-center text-[11px] text-muted">
          <span>A\u00fan no hay veredicto del defensor</span>
        </div>
      </section>
    )
  }

  const resultadoLabel: Record<string, string> = {
    compromiso_confirmado: 'Compromiso confirmado',
    intento_bloqueado: 'Intento bloqueado',
    sin_evidencia: 'Sin evidencia',
  }

  return (
    <section className="flex flex-col h-full border border-line rounded-lg bg-sidebar">
      <div className="flex items-center justify-between border-b border-line bg-sidebar px-4 py-2">
        <h2 className="text-[12px] font-semibold">Veredicto</h2>
        <span
          className={`px-1.5 py-0.5 rounded text-[9px] font-medium ${severidadColor[veredicto.severidad] ?? 'text-ink-2'}`}
        >
          {veredicto.severidad}
        </span>
      </div>
      <div className="p-3">
        <div className="text-[11px] font-semibold mb-1">
          {resultadoLabel[veredicto.resultado] ?? veredicto.resultado}
        </div>
        <p className="text-[11px] text-ink-2 leading-tight mb-3">
          {veredicto.resumen}
        </p>

        <div className="mb-3">
          <span className="text-[9px] text-ink block mb-0.5">T\u00e9cnicas involucradas</span>
          <div className="flex flex-wrap gap-1">
            {veredicto.tecnicas.map((id) => (
              <span
                key={id}
                className="text-[9px] text-muted border border-line/50 px-1 py-0.5 rounded font-mono"
              >
                {id}
              </span>
            ))}
          </div>
        </div>

        <div className="mb-3">
          <span className="text-[9px] text-ink block mb-0.5">Eventos de evidencia</span>
          <div className="flex flex-wrap gap-1">
            {veredicto.evidencia_event_ids.map((id) => (
              <span
                key={id}
                className="text-[9px] text-muted border border-line/50 px-1 py-0.5 rounded font-mono"
              >
                {id}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
