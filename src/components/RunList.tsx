import { useState } from 'react'
import { createRun } from '../api/client'
import { useDashboard } from '../context/dashboard'
import type { RunMode } from '../types/api-types'
import { RunListItem } from './RunListItem'

export function RunList() {
  const { state, dispatch } = useDashboard()
  const [creating, setCreating] = useState(false)
  const [mode, setMode] = useState<RunMode>('replay')
  const [error, setError] = useState<string | null>(null)

  const create = async () => {
    setCreating(true)
    setError(null)
    try {
      const { run_id } = await createRun({ mode })
      dispatch({ type: 'ADD_RUN', runId: run_id })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el run')
    } finally {
      setCreating(false)
    }
  }

  return (
    <>
      <div>
        <h2 className="mb-2 text-[13px] font-semibold">Runs</h2>
        {state.runIds.length === 0 ? (
          <p className="text-[13px] text-muted">Aún no hay runs</p>
        ) : (
          <ul className="space-y-1">
            {state.runIds.map((runId) => (
              <li key={runId}>
                <RunListItem
                  runId={runId}
                  run={state.runStatusCache[runId]}
                  isSelected={state.selectedRunId === runId}
                  onSelect={() => dispatch({ type: 'SELECT_RUN', runId })}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-2">
        <label className="flex items-center justify-between gap-2 text-[13px] text-ink-2">
          Modo
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as RunMode)}
            className="h-8 rounded-lg border border-line bg-raised px-2 text-ink"
          >
            <option value="replay">replay</option>
            <option value="live">live</option>
          </select>
        </label>
        <button
          type="button"
          onClick={create}
          disabled={creating}
          className="h-8 w-full rounded-lg bg-gold font-medium text-sidebar transition-colors disabled:opacity-50"
        >
          {creating ? 'Creando…' : 'Nuevo run'}
        </button>
        {error && <p role="alert" className="text-[13px] text-attack">{error}</p>}
      </div>
    </>
  )
}
