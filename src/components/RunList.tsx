import { useState } from 'react'
import { useDashboard } from '../context/dashboard'
import { createRun } from '../api/client'
import type { CreateRunResponse } from '../types/api-types'
import { RunListItem } from './RunListItem'

export function RunList() {
  const { state, dispatch } = useDashboard()
  const [creating, setCreating] = useState(false)
  const [newMode, setNewMode] = useState<'live' | 'replay'>('replay')

  const { runIds, selectedRunId, runStatusCache } = state

  const handleCreateRun = async () => {
    setCreating(true)
    try {
      const response: CreateRunResponse = await createRun({ mode: newMode })
      dispatch({ type: 'ADD_RUN', runId: response.run_id })
      dispatch({ type: 'SELECT_RUN', runId: response.run_id })
    } catch (error) {
      console.error('[kintsugi] No se pudo crear el run:', error)
    } finally {
      setCreating(false)
      setNewMode('replay')
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-3 border-b border-line bg-sidebar">
        <h2 className="text-[12px] font-semibold text-ink">Runs</h2>
      </div>

      <div className="flex-1 overflow-auto px-2 py-2 space-y-1">
        {runIds.length === 0 ? (
          <div className="px-3 py-4 text-[12px] text-muted text-center">
            Aún no hay runs
          </div>
        ) : (
          runIds.map((runId) => {
            const status = runStatusCache[runId]?.status ?? null
            const mode = runStatusCache[runId]?.mode ?? null
            const createdAt = runStatusCache[runId]?.created_at ?? null
            return (
              <RunListItem
                key={runId}
                runId={runId}
                status={status}
                mode={mode}
                createdAt={createdAt}
                isSelected={selectedRunId === runId}
                onSelect={(id) => dispatch({ type: 'SELECT_RUN', runId: id })}
              />
            )
          })
        )}
      </div>

      <div className="border-t border-line bg-sidebar p-3">
        <label className="flex items-center gap-2 text-[11px] text-ink-2">
          <span>Modo:</span>
          <select
            value={newMode}
            onChange={(e) => setNewMode(e.target.value as 'live' | 'replay')}
            className="bg-raised border border-line text-[11px] text-ink rounded px-2 py-1 focus:outline-none focus:border-gold"
          >
            <option value="replay">Replay</option>
            <option value="live">Live</option>
          </select>
        </label>
        <button
          onClick={handleCreateRun}
          disabled={creating}
          className={`mt-2 w-full py-2 text-[11px] font-semibold rounded transition-colors
            ${creating
              ? 'bg-muted text-ink-2 cursor-not-allowed'
              : 'bg-gold text-sidebar hover:bg-gold/90'}`}
        >
          {creating ? 'Creando…' : 'Nuevo run'}
        </button>
      </div>
    </div>
  )
}
