import { useCallback, useState } from 'react'
import { useDashboard } from '../context/dashboard'
import {
  approveRecommendation,
  rejectRecommendation,
} from '../api/client'
import type { RecommendationItem } from '../types/api-types'

/**
 * Panel derecho: tarjeta de recomendaci�n.
 * Permite aprobar/rechazar, muestra `cambio_concreto` para decidir y
 * revierte si la petici�n falla (R6, D11).
 */
export function RecommendationCard({ rec }: { rec: RecommendationItem }) {
  const { state } = useDashboard()
  const [deciding, setDeciding] = useState(false)
  const [decisionError, setDecisionError] = useState<string | null>(null)

  const onDecidir = useCallback(
    async (decision: 'approve' | 'reject') => {
      const runId = state.selectedRunId
      if (!runId) return
      setDeciding(true)
      setDecisionError(null)
      try {
        if (decision === 'approve') {
          await approveRecommendation(runId, rec.rec_id, {
            operator_id: sessionStorage.getItem('kintsugi_token') ?? '',
          })
        } else {
          await rejectRecommendation(runId, rec.rec_id, {
            operator_id: sessionStorage.getItem('kintsugi_token') ?? '',
          })
        }
      } catch (err) {
        setDecisionError(
          err instanceof Error ? err.message : 'No se pudo registrar la decisi�n',
        )
      } finally {
        setDeciding(false)
      }
    },
    [rec.rec_id, state.selectedRunId],
  )

  const riesgoColor: Record<string, string> = {
    critico: 'text-error',
    alto: 'text-attack',
    medio: 'text-muted',
    bajo: 'text-ok',
  }

  const estadoColor: Record<string, string> = {
    pendiente: 'text-muted',
    aprobada: 'text-ok',
    rechazada: 'text-error',
    aplicada: 'text-attack',
  }

  return (
    <section className="border border-line rounded-lg bg-card">
      <div className="px-3 py-2 border-b border-line bg-sidebar">
        <div className="flex justify-between items-baseline gap-1">
          <h3 className="text-[12px] font-semibold">{rec.descripcion}</h3>
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-medium ${riesgoColor[rec.nivel_riesgo] ?? 'text-ink-2'}`}
          >
            {rec.nivel_riesgo}
          </span>
        </div>
        <p className="text-[10px] text-ink mt-1">{rec.justificacion}</p>
      </div>

      <div className="p-3">
        {/* Cambio concreto (lo que se aplicar�) */}
        <div className="mb-3">
          <span className="text-[9px] text-ink block mb-0.5">Cambio concreto</span>
          <pre className="text-[9px] font-mono text-ink-2 bg-muted p-1.5 rounded overflow-x-auto whitespace-pre-wrap">
            {rec.cambio_concreto}
          </pre>
        </div>

        {/* Evidencia vinculada */}
        <div className="mb-3">
          <span className="text-[9px] text-ink block mb-0.5">Eventos de evidencia</span>
          <div className="flex flex-wrap gap-1">
            {rec.evidencia_event_ids.map((id) => (
              <span key={id} className="text-[9px] text-muted border border-line/50 px-1 py-0.5 rounded">
                {id}
              </span>
            ))}
          </div>
        </div>

        {/* Acciones */}
        <div className="flex flex-col sm:flex-row gap-2">
          {rec.estado === 'pendiente' ? (
            <>
              <button
                onClick={() => onDecidir('approve')}
                disabled={deciding}
                className="flex-1 py-1.5 text-[11px] font-semibold bg-ok text-white rounded disabled:opacity-50"
              >
                Aprobar
              </button>
              <button
                onClick={() => onDecidir('reject')}
                disabled={deciding}
                className="flex-1 py-1.5 text-[11px] font-semibold border border-line text-ink-2 rounded disabled:opacity-50"
              >
                Rechazar
              </button>
            </>
          ) : (
            <span
              className={`px-2 py-1 rounded text-[10px] font-medium ${estadoColor[rec.estado] ?? 'text-ink-2'}`}
            >
              {rec.estado}
            </span>
          )}
        </div>

        {decisionError && (
          <span className="text-[10px] text-error mt-2 block">{decisionError}</span>
        )}
      </div>
    </section>
  )
}
