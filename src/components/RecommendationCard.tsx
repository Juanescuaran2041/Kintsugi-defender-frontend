import { useState } from 'react'
import { approveRecommendation, rejectRecommendation } from '../api/client'
import type { RecommendationItem, RecommendationStatus, RiskLevel } from '../types/api-types'
import { OPERATOR_ID } from './format'
import { Seam } from './Seam'

const RIESGO: Record<RiskLevel, string> = {
  critico: 'Riesgo crítico',
  alto: 'Riesgo alto',
  medio: 'Riesgo medio',
  bajo: 'Riesgo bajo',
}

interface Props {
  runId: string
  rec: RecommendationItem
  canDecide: boolean
  onDecided: () => void
}

export function RecommendationCard({ runId, rec, canDecide, onDecided }: Props) {
  const [sent, setSent] = useState<RecommendationStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  // La decisión se ve al instante y se revierte si la petición falla.
  const estado = rec.estado === 'pendiente' ? (sent ?? rec.estado) : rec.estado

  const decide = async (approve: boolean) => {
    setSent(approve ? 'aprobada' : 'rechazada')
    setError(null)
    try {
      const send = approve ? approveRecommendation : rejectRecommendation
      await send(runId, rec.rec_id, { operator_id: OPERATOR_ID })
      onDecided()
    } catch (err) {
      setSent(null)
      setError(err instanceof Error ? err.message : 'No se pudo registrar la decisión')
    }
  }

  return (
    <article className="mb-2 rounded-xl border border-line bg-card p-3">
      <p className={`mb-1 text-xs ${rec.nivel_riesgo === 'critico' ? 'text-attack' : 'text-ink-2'}`}>
        {RIESGO[rec.nivel_riesgo] ?? rec.nivel_riesgo}
      </p>
      <p className="text-[13px]">{rec.descripcion}</p>
      <p className="mt-1 mb-2 text-xs text-muted">
        {rec.justificacion}
        {rec.evidencia_event_ids.length > 0 && ` (${rec.evidencia_event_ids.join(', ')})`}
      </p>
      <details>
        <summary className="cursor-pointer text-xs text-ink-2">Ver el cambio exacto</summary>
        <pre className="mt-2 rounded-lg bg-sidebar p-2 font-mono text-xs leading-4 break-all whitespace-pre-wrap">
          {rec.cambio_concreto}
        </pre>
      </details>
      {estado === 'pendiente' ? (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            disabled={!canDecide}
            onClick={() => decide(true)}
            className="h-8 flex-1 rounded-lg bg-gold font-medium text-sidebar disabled:opacity-50"
          >
            Aprobar
          </button>
          <button
            type="button"
            disabled={!canDecide}
            onClick={() => decide(false)}
            className="h-8 flex-1 rounded-lg border border-line bg-raised disabled:opacity-50"
          >
            Rechazar
          </button>
        </div>
      ) : estado === 'aplicada' ? (
        <p className="mt-2 flex items-center gap-2 text-[13px] text-gold">
          <Seam className="h-4 w-12" />
          Aplicada
        </p>
      ) : (
        <p className="mt-2 text-[13px] text-ink-2">{estado === 'aprobada' ? 'Aprobada' : 'Rechazada'}</p>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-attack">{error}</p>}
    </article>
  )
}
