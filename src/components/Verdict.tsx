import { useDashboard } from '../context/dashboard'
import type { Veredicto } from '../types/api-types'

const RESULTADOS: Record<Veredicto['resultado'], string> = {
  compromiso_confirmado: 'Compromiso confirmado',
  intento_bloqueado: 'Intento bloqueado',
  sin_evidencia: 'Sin evidencia',
}

export function Verdict() {
  const { state } = useDashboard()
  const veredicto = state.runStatusCache[state.selectedRunId ?? '']?.veredicto
  if (!veredicto) return null

  return (
    <section className="mb-4">
      <h2 className="mb-2 text-[13px] font-semibold">Veredicto</h2>
      <p className="font-medium">
        {RESULTADOS[veredicto.resultado] ?? veredicto.resultado}
        <span className="ml-2 text-xs text-muted">severidad {veredicto.severidad}</span>
      </p>
      <p className="mt-1 text-[13px] text-ink-2">{veredicto.resumen}</p>
      <p className="mt-1 font-mono text-xs text-muted">{veredicto.evidencia_event_ids.join(', ')}</p>
    </section>
  )
}
