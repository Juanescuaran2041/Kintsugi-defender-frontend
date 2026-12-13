import { useState, useEffect } from 'react'
import { useDashboard } from '../context/dashboard'
import { getScore } from '../api/client'
import type { ScoreResponse } from '../types/api-types'

export function ScoreGauge() {
  const { state } = useDashboard()
  const { selectedRunId, runStatusCache } = state
  const [score, setScore] = useState<ScoreResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const status = runStatusCache[selectedRunId ?? '']?.status
    const isTerminal =
      status === 'completed' || status === 'interrupted' || status === 'failed'

    if (!selectedRunId || !isTerminal) {
      return
    }

    void getScore(selectedRunId).then(
      (data) => {
        setScore(data)
      },
      (err) => {
        setError(
          err instanceof Error ? err.message : 'No se pudo cargar el puntaje',
        )
      },
    )
  }, [selectedRunId, runStatusCache])

  if (!selectedRunId) {
    return (
      <div className="px-3 py-2 border-b border-line bg-sidebar">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-muted" />
          <span className="text-ink-2">PENDING</span>
        </div>
      </div>
    )
  }

  const status = runStatusCache[selectedRunId]?.status
  const isTerminal =
    status === 'completed' || status === 'interrupted' || status === 'failed'

  if (!isTerminal) {
    return (
      <div className="px-3 py-2 border-b border-line bg-sidebar">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-muted animate-pulse" />
          <span className="text-ink-2">PENDING</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="px-3 py-2 border-b border-line bg-sidebar">
        <p className="text-[10px] text-attack">{error}</p>
      </div>
    )
  }

  if (!score) {
    return (
      <div className="px-3 py-2 border-b border-line bg-sidebar">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-muted animate-pulse" />
          <span className="text-ink-2">Calculando…</span>
        </div>
      </div>
    )
  }

  const deltaColor = score.delta > 0 ? 'text-ok' : 'text-attack'

  return (
    <div className="px-3 py-2 border-b border-line bg-sidebar">
      <div className="flex items-center justify-between text-[10px] mb-1">
        <span className="text-ink-2 uppercase tracking-wider">Puntaje</span>
        <span className="text-ink font-mono">{score.score_after}</span>
      </div>
      <div className="flex items-center justify-between text-[11px] text-ink-2">
        <span>Antes</span>
        <span className="font-mono">{score.score_before}</span>
      </div>
      <div className="flex items-center justify-between text-[11px] text-ink-2">
        <span>Después</span>
        <span className="font-mono">{score.score_after}</span>
      </div>
      <div className={`flex items-center justify-between text-[11px] font-mono ${deltaColor}`}>
        <span>Delta</span>
        <span>{score.delta > 0 ? '+' : ''}{score.delta}</span>
      </div>
    </div>
  )
}
