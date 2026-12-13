import { useCallback, useEffect, useReducer, useState, type ReactNode } from 'react'
import { getRunStatus } from '../api/client'
import { usePolling } from '../hooks/usePolling'
import { DashboardContext, STORAGE_KEY, dashboardReducer, isTerminal, parseRunIds } from './dashboard'

function init() {
  const runIds = parseRunIds(localStorage.getItem(STORAGE_KEY))
  return { selectedRunId: runIds[0] ?? null, runIds, runStatusCache: {}, statusError: null }
}

/** Único polling de estado de la app (D6). */
export function DashboardProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(dashboardReducer, undefined, init)
  const [restored] = useState(state.runIds)
  const { selectedRunId, runIds } = state

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(runIds)), [runIds])

  // Estado inicial de los runs guardados; los que fallen se reintentan al seleccionarlos.
  useEffect(() => {
    for (const runId of restored) {
      getRunStatus(runId)
        .then((status) => dispatch({ type: 'UPDATE_STATUS', runId, status }))
        .catch(() => {})
    }
  }, [restored])

  const fetcher = useCallback(async () => {
    const runId = selectedRunId!
    try {
      const status = await getRunStatus(runId)
      dispatch({ type: 'UPDATE_STATUS', runId, status })
      dispatch({ type: 'SET_STATUS_ERROR', error: null })
      return status
    } catch (err) {
      dispatch({ type: 'SET_STATUS_ERROR', error: err instanceof Error ? err.message : 'Error desconocido' })
      throw err
    }
  }, [selectedRunId])

  const finished = isTerminal(state.runStatusCache[selectedRunId ?? '']?.status)
  const { error } = usePolling(fetcher, finished ? 0 : 2000, selectedRunId !== null)

  return (
    <DashboardContext.Provider value={{ state, dispatch, statusError: error }}>{children}</DashboardContext.Provider>
  )
}
