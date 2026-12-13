import { createContext, useContext, type Dispatch } from 'react'
import type { RunStatus, RunStatusResponse } from '../types/api-types'

export const STORAGE_KEY = 'kintsugi_run_ids'

export interface DashboardState {
  selectedRunId: string | null
  runIds: string[]
  runStatusCache: Record<string, RunStatusResponse>
  statusError: string | null
}

export type DashboardAction =
  | { type: 'SELECT_RUN'; runId: string }
  | { type: 'ADD_RUN'; runId: string }
  | { type: 'UPDATE_STATUS'; runId: string; status: RunStatusResponse }
  | { type: 'SET_STATUS_ERROR'; error: string | null }

export function dashboardReducer(state: DashboardState, action: DashboardAction): DashboardState {
  switch (action.type) {
    case 'SELECT_RUN':
      return { ...state, selectedRunId: action.runId }
    case 'ADD_RUN':
      return {
        ...state,
        selectedRunId: action.runId,
        runIds: [action.runId, ...state.runIds.filter((id) => id !== action.runId)],
      }
    case 'UPDATE_STATUS':
      return { ...state, runStatusCache: { ...state.runStatusCache, [action.runId]: action.status } }
    case 'SET_STATUS_ERROR':
      return { ...state, statusError: action.error }
  }
}

/** localStorage es entrada no fiable: cualquier cosa que no sea una lista de textos se ignora. */
export function parseRunIds(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

export const isTerminal = (status: RunStatus | undefined) =>
  status === 'completed' || status === 'interrupted' || status === 'failed'

export interface DashboardContextValue {
  state: DashboardState
  dispatch: Dispatch<DashboardAction>
  /** Error del último polling del run seleccionado. */
  statusError: string | null
}

export const DashboardContext = createContext<DashboardContextValue | null>(null)

export function useDashboard() {
  const value = useContext(DashboardContext)
  if (!value) throw new Error('useDashboard necesita DashboardProvider')
  return value
}
