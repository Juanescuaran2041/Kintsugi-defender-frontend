import { Assistant } from './Assistant'
import { useEffect, useRef, useState } from 'react'
import { useDashboard } from '../context/dashboard'
import type { DecisionAtacante, TechniqueOutcome } from '../types/api-types'
import { hora, OUTCOME_LABELS, STATUS_LABELS } from './format'

const MOTIVOS: Record<string, string> = {
  ya_ejecutada_en_fase: 'esa técnica ya se ejecutó en esta fase',
  tecnica_no_en_catalogo: 'la técnica no está en el catálogo',
  t1078004_debe_ir_primero: 'la clave filtrada se prueba primero',
  respuesta_invalida: 'la respuesta del modelo no fue JSON válido',
  not_in_allowlist: 'el recurso no está permitido',
}

/** Qué vio → por qué → qué hizo → qué pasó. */
function Decision({ d }: { d: DecisionAtacante }) {
  const resultado = d.resultado ? (OUTCOME_LABELS[d.resultado as TechniqueOutcome] ?? d.resultado) : null
  return (
    <>
      <span className="block">{d.observacion}</span>
      <span className="block text-ink-2">{d.razonamiento}</span>
      <span className="block">
        {d.tecnica_propuesta}
        {d.fase === 'reattack' && ' (reataque)'}
        {d.origen === 'fallback' && ' (orden del catálogo)'}
        {d.aceptada
          ? resultado && ` → ${resultado}`
          : ` → Rechazada: ${MOTIVOS[d.motivo_rechazo ?? ''] ?? d.motivo_rechazo}`}
      </span>
    </>
  )
}

export function LiveConsole() {
  const [view, setView] = useState('Consola')
  const { state, statusError } = useDashboard()
  const status = state.runStatusCache[state.selectedRunId ?? '']
  const logRef = useRef<HTMLOListElement>(null)
  const decisiones = status?.decisiones ?? []

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [view, decisiones.length, status?.status, statusError])

  const line = 'grid grid-cols-[64px_72px_1fr] gap-2 py-1'

  return (
    <section className="flex min-h-0 flex-1 flex-col rounded-xl border border-line bg-sidebar">
      <div className="flex items-center justify-between border-b border-line px-4 text-[13px]">
        <div role="group" aria-label="Vista de consola" className="flex gap-4">
          {['Consola', 'Chat'].map((label) => (
            <button type="button" key={label} aria-pressed={view === label} onClick={() => setView(label)}
              className="border-b-2 border-transparent py-3 font-semibold text-ink-2 aria-pressed:border-gold aria-pressed:text-ink">
              {label}
            </button>
          ))}
        </div>
        <span className="font-normal text-muted">{status ? STATUS_LABELS[status.status] : ''}</span>
      </div>
      <Assistant key={state.selectedRunId} runId={state.selectedRunId} visible={view === 'Chat'} />
      <ol hidden={view !== 'Consola'} ref={logRef} className="min-h-0 flex-1 overflow-auto px-4 py-3 font-mono text-xs leading-5" aria-live="polite">
        {!state.selectedRunId && <li className="text-muted">Crea un run para ver al atacante en acción</li>}
        {state.selectedRunId && !status && !statusError && <li className="text-muted">Cargando…</li>}
        {status && (
          <li className={line}>
            <time className="text-muted">{hora(status.created_at)}</time>
            <span className="text-ink-2">Sistema</span>
            <span>Run iniciado en modo {status.mode}</span>
          </li>
        )}
        {decisiones.map((d) => (
          <li key={`${d.fase}-${d.paso}`} className={line}>
            <time className="text-muted">{d.timestamp ? hora(d.timestamp) : ''}</time>
            <span className="text-attack">Atacante</span>
            <span>
              <Decision d={d} />
            </span>
          </li>
        ))}
        {status && status.status !== 'pending' && status.status !== 'attacking' && (
          <li className={line}>
            <time className="text-muted">{hora(status.updated_at)}</time>
            <span className="text-defend">Defensor</span>
            <span>{STATUS_LABELS[status.status]}</span>
          </li>
        )}
        {statusError && (
          <li className={line} role="alert">
            <span />
            <span className="text-ink-2">Sistema</span>
            <span className="text-attack">{statusError}</span>
          </li>
        )}
      </ol>
    </section>
  )
}
