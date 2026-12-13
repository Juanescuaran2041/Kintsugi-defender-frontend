import { useCallback, useEffect, useState } from 'react'

interface State<T> {
  source: unknown
  data: T | null
  error: string | null
}

/**
 * Consulta `fetcher` cada `intervalMs`; con `intervalMs = 0` consulta una vez.
 * `fetcher` debe venir de useCallback: al cambiar, se descartan los datos anteriores.
 * Un error conserva el último dato y no detiene el polling (R3.5).
 */
export function usePolling<T>(fetcher: () => Promise<T>, intervalMs: number, enabled = true) {
  const [state, setState] = useState<State<T>>({ source: null, data: null, error: null })
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const tick = async () => {
      try {
        const data = await fetcher()
        if (!cancelled) setState({ source: fetcher, data, error: null })
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Error desconocido'
        if (!cancelled)
          setState((s) => ({ source: fetcher, data: s.source === fetcher ? s.data : null, error: message }))
      }
      // Encadenado: nunca hay dos peticiones a la vez.
      if (!cancelled && intervalMs > 0) timer = setTimeout(tick, intervalMs)
    }
    void tick()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [fetcher, intervalMs, enabled, attempt])

  const fresh = state.source === fetcher
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, loading: enabled && !fresh, retry }
}
