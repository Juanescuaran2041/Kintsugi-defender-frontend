import { useEffect, useMemo, useRef } from 'react'
import { useDashboard } from '../context/dashboard'
import type { RunStatus } from '../types/api-types'

interface LogEntry {
  time: string
  type: 'attack' | 'defend' | 'system'
  who: string
  message: string
}

const STATUS_LABELS: Record<RunStatus, string> = {
  pending: 'Pendiente',
  attacking: 'Atacando',
  investigating: 'Investigando',
  awaiting_approval: 'Esperando aprobación',
  applying: 'Aplicando',
  reattacking: 'Reatacando',
  scoring: 'Puntuando',
  completed: 'Completado',
  interrupted: 'Interrumpido',
  failed: 'Fallido',
}

export function LiveConsole() {
  const { state } = useDashboard()
  const { selectedRunId, runStatusCache, statusError } = state
  const logRef = useRef<HTMLOListElement>(null)

  const status = runStatusCache[selectedRunId ?? '']

  const log: LogEntry[] = useMemo(() => {
    if (!selectedRunId || !status) {
      return []
    }

    const entries: LogEntry[] = []

    // Entrada inicial: creación del run.
    entries.push({
      time: status.created_at.slice(11, 19),
      type: 'system',
      who: 'Sistema',
      message: `Run iniciado en modo ${status.mode}`,
    })

    // Decisiones del atacante (bitácora).
    if (status.decisiones && status.decisiones.length > 0) {
      for (const d of status.decisiones) {
        const aceptada = d.aceptada ? 'aceptada' : 'rechazada'
        const origenTag = d.origen === 'fallback' ? ' (fallback)' : ''
        const motivo = d.motivo_rechazo ? ` — ${d.motivo_rechazo}` : ''
        const resultado = d.resultado ? ` → ${d.resultado}` : ''

        entries.push({
          time: d.timestamp.slice(11, 19),
          type: 'attack',
          who: 'Atacante',
          message: `Paso ${d.paso} (${d.fase}): "${d.observacion}" — ${d.razonamiento} — técnica ${d.tecnica_propuesta} (${aceptada}${origenTag}${motivo}${resultado})`,
        })
      }
    }

    // Cambio de estado del defensor.
    entries.push({
      time: status.updated_at.slice(11, 19),
      type: 'defend',
      who: 'Defensor',
      message: `Estado: ${STATUS_LABELS[status.status] ?? status.status}`,
    })

    // Veredicto si existe.
    if (status.veredicto) {
      entries.push({
        time: status.updated_at.slice(11, 19),
        type: 'defend',
        who: 'Defensor',
        message: `Veredicto: ${status.veredicto.resultado} (${status.veredicto.severidad}) — ${status.veredicto.resumen}`,
      })
    }

    // Error de polling si lo hay.
    if (statusError) {
      entries.push({
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'system',
        who: 'Sistema',
        message: statusError,
      })
    }

    return entries
  }, [selectedRunId, status, statusError])

  // Autoscroll al final del log.
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [log])

  if (!selectedRunId) {
    return (
      <div className="flex flex-col h-full p-4">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-muted" />
          <span className="text-ink-2">Selecciona un run</span>
        </div>
      </div>
    )
  }

  if (!status) {
    return (
      <div className="flex flex-col h-full p-4">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-muted animate-pulse" />
          <span className="text-ink-2">Cargando…</span>
        </div>
      </div>
    )
  }

  const isTerminal =
    status.status === 'completed' ||
    status.status === 'interrupted' ||
    status.status === 'failed'

  return (
    <section className="flex flex-col h-full border border-line rounded-lg bg-sidebar">
      <div className="flex items-center justify-between border-b border-line bg-sidebar px-4 py-2">
        <h2 className="text-[12px] font-semibold">Consola</h2>
        <span className={`text-[10px] ${isTerminal ? 'text-ok' : 'text-ink-2'}`}>
          {STATUS_LABELS[status.status] ?? status.status}
        </span>
      </div>
      <ol
        ref={logRef}
        className="flex-1 overflow-y-auto p-4 list-none font-mono text-[11px] leading-relaxed"
        aria-live="polite"
      >
        {log.length === 0 ? (
          <li className="text-muted">Sin actividad</li>
        ) : (
          log.map((entry, i) => (
            <li
              key={i}
              className={`flex gap-2 py-1 ${entry.type === 'attack' ? 'text-attack' : entry.type === 'defend' ? 'text-defend' : 'text-ink-2'}`}
            >
              <time className="text-muted">{entry.time}</time>
              <span className="text-ink-2 uppercase tracking-wider">{entry.who}</span>
              <span className="break-words">{entry.message}</span>
            </li>
          ))
        )}
      </ol>
    </section>
  )
}
