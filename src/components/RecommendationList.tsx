import { useCallback } from 'react'
import { getRecommendations } from '../api/client'
import { isTerminal, useDashboard } from '../context/dashboard'
import { usePolling } from '../hooks/usePolling'
import { RecommendationCard } from './RecommendationCard'

export function RecommendationList() {
  const { state } = useDashboard()
  const { selectedRunId } = state
  const status = state.runStatusCache[selectedRunId ?? '']?.status

  const fetcher = useCallback(
    async () => (await getRecommendations(selectedRunId!)).recommendations,
    [selectedRunId],
  )
  const { data, error, loading, retry } = usePolling(fetcher, isTerminal(status) ? 0 : 2000, !!selectedRunId)

  return (
    <section>
      <h2 className="mb-2 text-[13px] font-semibold">Recomendaciones</h2>
      {error && <p role="alert" className="mb-2 text-[13px] text-attack">{error}</p>}
      {!data?.length ? (
        <p className="text-[13px] text-muted">
          {loading ? 'Cargando…' : 'Aparecen cuando el defensor termina de investigar'}
        </p>
      ) : (
        data.map((rec) => (
          <RecommendationCard
            key={rec.rec_id}
            runId={selectedRunId!}
            rec={rec}
            canDecide={status === 'awaiting_approval'}
            onDecided={retry}
          />
        ))
      )}
    </section>
  )
}
