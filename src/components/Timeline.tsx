import { useCallback } from 'react'
import { useDashboard } from '../context/dashboard'
import { getTimeline } from '../api/client'
import { usePolling } from '../hooks/usePolling'
import type { TimelineEntry } from '../types/api-types'

/**
 * Panel derecho: l�nea de tiempo de hallazgos.
 * Fusiona por hallazgo_id (si el backend repite un id, se queda con la entrada m�s reciente)
 * y ordena de forma ascendente por timestamp (R5).
 */
export function Timeline() {
  const { state } = useDashboard()
  const { selectedRunId } = state

  const fetcher = useCallback(async () => {
    if (!selectedRunId) return [] as TimelineEntry[]
    const data = await getTimeline(selectedRunId)
    return data.timeline
  }, [selectedRunId])

  const { data: rawTimeline, error, loading } = usePolling<TimelineEntry[]>(fetcher, 0, !!selectedRunId)

  // Merge por hallazgo_id: si hay duplicados, conserva la entrada m�s reciente.
  const porId = new Map<string, TimelineEntry>()
  for (const e of rawTimeline ?? []) {
    const previa = porId.get(e.hallazgo_id)
    if (!previa || e.timestamp > previa.timestamp) porId.set(e.hallazgo_id, e)
  }

  // Orden ascendente por timestamp.
  const timeline = Array.from(porId.values()).sort(
    (a, b) => (a.timestamp ?? '').localeCompare(b.timestamp ?? ''),
  )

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

  if (loading) {
    return (
      <div className="px-4 py-2 border-b border-line bg-sidebar">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-muted animate-pulse" />
          <span className="text-ink-2">Cargando…</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="px-4 py-2 border-b border-line bg-sidebar">
        <span className="text-[10px] text-error">{error}</span>
      </div>
    )
  }

  return (
    <section className="flex flex-col h-full border border-line rounded-lg bg-sidebar">
      <div className="flex items-center justify-between border-b border-line bg-sidebar px-4 py-2">
        <h2 className="text-[12px] font-semibold">L�nea de tiempo</h2>
        <span className="text-[10px] text-ink-2">{timeline.length} eventos</span>
      </div>
      {timeline.length === 0 ? (
        <div className="flex-1 p-4 text-[11px] text-muted">Sin eventos</div>
      ) : (
        <ul className="flex-1 overflow-y-auto p-3 space-y-2">
          {timeline.map((e) => (
            <li key={e.hallazgo_id} className="border-b border-line/50 pb-1 last:border-0">
              <div className="flex justify-between text-[10px] mb-0.5">
                <span className="font-mono text-ink">{e.event_name}</span>
                <span className="text-muted">{e.timestamp.slice(11, 19)}</span>
              </div>
              <div className="text-[11px] text-ink-2 leading-tight">{e.descripcion}</div>
              <div className="flex gap-1 text-[9px] text-muted mt-1">
                <span className="font-mono">{e.tecnica_mitre}</span>
                <span>{e.source_ip}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
