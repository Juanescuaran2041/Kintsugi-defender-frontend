import type { RunStatus } from '../types/api-types'

interface RunListItemProps {
  runId: string
  status: RunStatus | null
  mode: string | null
  createdAt: string | null
  isSelected: boolean
  onSelect: (runId: string) => void
}

const STATUS_COLORS: Record<RunStatus, string> = {
  pending: 'bg-muted',
  attacking: 'bg-attack',
  investigating: 'bg-muted',
  awaiting_approval: 'bg-muted',
  applying: 'bg-muted',
  reattacking: 'bg-muted',
  scoring: 'bg-muted',
  completed: 'bg-ok',
  interrupted: 'bg-attack',
  failed: 'bg-attack',
}

export function RunListItem({
  runId,
  status,
  mode,
  createdAt,
  isSelected,
  onSelect,
}: RunListItemProps) {
  const shortId = runId.replace(/^mock-/, '').slice(0, 8)
  const statusColor = status ? STATUS_COLORS[status] : 'bg-muted'

  return (
    <button
      onClick={() => onSelect(runId)}
      className={`
        flex items-center gap-3 px-3 py-2.5 text-sm
        transition-colors
        ${isSelected
          ? 'bg-raised border-l-2 border-gold text-ink'
          : 'bg-card border-transparent hover:bg-raised text-ink-2'}
      `}
      aria-pressed={isSelected}
    >
      <span
        className={`w-2 h-2 rounded-full ${statusColor}`}
        aria-label={`Estado: ${status ?? 'desconocido'}`}
      />
      <div className="flex-1 min-w-0">
        <div className="truncate font-mono text-[11px] text-ink">{shortId}</div>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-[10px] text-muted uppercase tracking-wider">
            {mode ?? '—'}
          </span>
          {createdAt && (
            <span className="text-[10px] text-muted">
              {new Date(createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
