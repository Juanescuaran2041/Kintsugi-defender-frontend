import { useCallback } from 'react'
import { getTimeline } from '../api/client'
import { isTerminal, useDashboard } from '../context/dashboard'
import { usePolling } from '../hooks/usePolling'
import { hora } from './format'

export function Timeline() {
  const { state } = useDashboard()
  const { selectedRunId } = state
  const status = state.runStatusCache[selectedRunId ?? '']?.status

  const fetcher = useCallback(async () => (await getTimeline(selectedRunId!)).timeline, [selectedRunId])
  const { data, error, loading } = usePolling(fetcher, isTerminal(status) ? 0 : 2000, !!selectedRunId)

  // Merge por hallazgo_id y orden ascendente (R5).
  const events = [...new Map((data ?? []).map((e) => [e.hallazgo_id, e])).values()].sort((a, b) =>
    (a.timestamp ?? '').localeCompare(b.timestamp ?? ''),
  )

  return (
    <section>
      <h2 className="mb-2 text-[13px] font-semibold">Línea de tiempo</h2>
      {error && <p role="alert" className="mb-2 text-[13px] text-attack">{error}</p>}
      {events.length === 0 ? (
        <p className="text-[13px] text-muted">{loading ? 'Cargando…' : 'Sin eventos todavía'}</p>
      ) : (
        <ul>
          {events.map((e) => (
            <li key={e.hallazgo_id} className="grid grid-cols-[64px_1fr_auto] gap-2 py-1 font-mono text-xs">
              <time className="text-muted">{e.timestamp ? hora(e.timestamp) : ''}</time>
              <span className="truncate" title={e.descripcion}>{e.event_name}</span>
              <span className="text-muted">{e.tecnica_mitre}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
