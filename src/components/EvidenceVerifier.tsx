import { useCallback, useState } from 'react'
import { useDashboard } from '../context/dashboard'
import { verifyEvidence } from '../api/client'

/**
 * Panel derecho: verificador de integridad de evidencia.
 * Estados: v\u00e1lido, alterado y error (R8, D7).
 * El hash solo se muestra tras verificar (ning\u00fan endpoint lo devuelve antes).
 */
export function EvidenceVerifier() {
  const { state } = useDashboard()
  const { selectedRunId, runStatusCache } = state
  const status = runStatusCache[selectedRunId ?? '']
  const [verificando, setVerificando] = useState(false)
  const [resultado, setResultado] = useState<'ok' | 'alterada' | 'error' | null>(
    null,
  )
  const [sha, setSha] = useState<{ stored: string; calculated: string } | null>(
    null,
  )
  const [error, setError] = useState<string | null>(null)

  const onVerify = useCallback(async () => {
    if (!selectedRunId) return
    setVerificando(true)
    setResultado(null)
    setSha(null)
    setError(null)
    try {
      const resp = await verifyEvidence(selectedRunId)
      setResultado(resp.integrity)
      setSha({ stored: resp.sha256_stored, calculated: resp.sha256_calculated })
    } catch (err) {
      setResultado('error')
      setError(
        err instanceof Error ? err.message : 'No se pudo verificar la evidencia',
      )
    } finally {
      setVerificando(false)
    }
  }, [selectedRunId])

  const yaSellado = Boolean(status?.score_after) // evidencia solo sella al finalizar el ciclo

  if (!selectedRunId) {
    return (
      <div className="px-4 py-2 border-b border-line bg-sidebar">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-muted" />
          <span className="text-ink-2">Selecciona un run</span>
        </div>
      </div>
    )
  }

  return (
    <section className="flex flex-col h-full border border-line rounded-lg bg-sidebar">
      <div className="flex items-center justify-between border-b border-line bg-sidebar px-4 py-2">
        <h2 className="text-[12px] font-semibold">Evidencia</h2>
      </div>
      <div className="p-3">
        {!yaSellado ? (
          <div className="flex flex-col h-full items-center justify-center gap-2 text-[11px] text-muted">
            <span>A\u00fan no hay paquete sellado</span>
          </div>
        ) : (
          <>
            <button
              onClick={onVerify}
              disabled={verificando}
              className="w-full py-2 text-[11px] font-semibold border border-line rounded text-ink-2 disabled:opacity-50"
            >
              {verificando ? 'Verificando…' : 'Verificar integridad'}
            </button>

            {resultado === 'error' && (
              <div className="mt-2 p-2 rounded bg-error/10 border border-error/30">
                <span className="text-[10px] text-error">{error}</span>
              </div>
            )}

            {resultado === 'ok' && sha && (
              <div className="mt-2 p-2 rounded bg-ok/10 border border-ok/30">
                <span className="text-[10px] text-ok">Integridad v\u00e1lida</span>
                <pre className="text-[9px] font-mono text-ink mt-1 whitespace-pre-wrap">
                  SHA-256: {sha.stored}
                </pre>
                <span className="text-[9px] text-ink mt-1 block">
                  Hash recalcado coincide con el sellado.
                </span>
              </div>
            )}

            {resultado === 'alterada' && sha && (
              <div className="mt-2 p-2 rounded bg-error/10 border border-error/30">
                <span className="text-[10px] text-error">Evidencia alterada</span>
                <pre className="text-[9px] font-mono text-ink mt-1 whitespace-pre-wrap">
                  Almacenado: {sha.stored}
                  Recalcado: {sha.calculated}
                </pre>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
