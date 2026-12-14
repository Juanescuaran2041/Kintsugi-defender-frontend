import { useState } from 'react'
import { ApiRequestError, verifyEvidence } from '../api/client'
import { useDashboard } from '../context/dashboard'
import type { EvidenceTamperedBody } from '../types/api-types'

type Result =
  | { kind: 'ok'; sha: string }
  | { kind: 'tampered'; stored: string; calculated: string }
  | { kind: 'error'; message: string }

const short = (sha: string) => `${sha.slice(0, 8)}…${sha.slice(-4)}`

/** El hash solo se conoce después de verificar (D7). */
export function EvidenceVerifier() {
  const { state } = useDashboard()
  const { selectedRunId } = state
  const sealed = state.runStatusCache[selectedRunId ?? '']?.status === 'completed'
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<Result | null>(null)

  const verify = async () => {
    setChecking(true)
    setResult(null)
    try {
      const response = await verifyEvidence(selectedRunId!)
      setResult({ kind: 'ok', sha: response.sha256_stored })
    } catch (err) {
      const body = err instanceof ApiRequestError ? (err.data as EvidenceTamperedBody | undefined) : undefined
      setResult(
        body?.error === 'EVIDENCE_TAMPERED'
          ? { kind: 'tampered', stored: body.sha256_stored, calculated: body.sha256_calculated }
          : { kind: 'error', message: err instanceof Error ? err.message : 'No se pudo verificar' },
      )
    } finally {
      setChecking(false)
    }
  }

  return (
    <section>
      <h2 className="mb-2 text-[13px] font-semibold">Evidencia</h2>
      <div className="mb-2 text-[13px]" aria-live="polite">
        {!result && (
          <p className="text-ink-2">{sealed ? 'Paquete sellado, sin verificar' : 'Aún no hay paquete sellado'}</p>
        )}
        {result?.kind === 'ok' && (
          <>
            <p className="text-ok">Evidencia válida</p>
            <p className="font-mono text-xs" title={result.sha}>sha256 {short(result.sha)}</p>
          </>
        )}
        {result?.kind === 'tampered' && (
          <>
            <p className="text-attack">Evidencia alterada</p>
            <p className="font-mono text-xs">sellado {short(result.stored)}</p>
            <p className="font-mono text-xs">actual {short(result.calculated)}</p>
          </>
        )}
        {result?.kind === 'error' && <p className="text-attack">{result.message}</p>}
      </div>
      <button
        type="button"
        onClick={verify}
        disabled={!sealed || checking}
        className="h-8 w-full rounded-lg border border-line bg-raised disabled:opacity-50"
      >
        {checking ? 'Verificando…' : 'Verificar integridad'}
      </button>
    </section>
  )
}
