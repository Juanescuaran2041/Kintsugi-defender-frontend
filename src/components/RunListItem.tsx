import type { RunStatusResponse } from '../types/api-types'
import { hora, STATUS_LABELS } from './format'

interface RunListItemProps {
  runId: string
  run: RunStatusResponse | undefined
  isSelected: boolean
  onSelect: () => void
}

export function RunListItem({ runId, run, isSelected, onSelect }: RunListItemProps) {
  const live = run?.status === 'attacking' || run?.status === 'reattacking'
  const dot = live ? 'bg-attack animate-pulse' : run?.status === 'awaiting_approval' ? 'bg-gold' : 'bg-muted'

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={isSelected}
      className={`block w-full rounded-lg px-3 py-2 text-left transition-colors ${isSelected ? 'bg-raised' : 'hover:bg-card'}`}
    >
      <span className="block truncate font-mono text-xs">{runId.replace(/^mock-/, '').slice(0, 8)}</span>
      <span className="flex items-center gap-2 text-xs text-muted">
        <i className={`size-1.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
        {run ? `${STATUS_LABELS[run.status]}, ${hora(run.created_at)}` : 'Sin datos'}
      </span>
    </button>
  )
}
