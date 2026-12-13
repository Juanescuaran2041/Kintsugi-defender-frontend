import { useCallback } from 'react'
import { useDashboard } from '../context/dashboard'
import { getRecommendations } from '../api/client'
import { usePolling } from '../hooks/usePolling'
import { RecommendationCard } from './RecommendationCard'
import type { RecommendationItem } from '../types/api-types'

/**
 * Panel derecho: lista de recomendaciones del run seleccionado.
 * Obtiene las recomendaciones con polling y renderiza una tarjeta por cada una (R6, D11).
 */
export function RecommendationList() {
  const { state } = useDashboard()
  const { selectedRunId } = state

  const fetcher = useCallback(async () => {
    if (!selectedRunId) return [] as RecommendationItem[]
    const data = await getRecommendations(selectedRunId)
    return data.recommendations
  }, [selectedRunId])

  const { data: recommendations, error, loading } = usePolling<
    RecommendationItem[]
  >(fetcher, 0, !!selectedRunId)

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
    <section className="flex flex-col h-full border border-line rounded-lg bg-sidebar min-h-0 flex-1 overflow-auto">
      <div className="flex items-center justify-between border-b border-line bg-sidebar px-4 py-2">
        <h2 className="text-[12px] font-semibold">Recomendaciones</h2>
        <span className="text-[10px] text-ink-2">
          {(recommendations ?? []).length} pendientes de decisi�n
        </span>
      </div>
      {(recommendations ?? []).length === 0 ? (
        <div className="flex-1 p-4 text-[11px] text-muted">
          Sin recomendaciones
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {(recommendations ?? []).map((rec) => (
            <RecommendationCard key={rec.rec_id} rec={rec} />
          ))}
        </div>
      )}
    </section>
  )
}
