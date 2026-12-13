import { useState } from 'react'
import { activateKillSwitch } from '../api/client'
import type { KillSwitchResponse } from '../types/api-types'

const OPERATOR_KEY = 'kintsugi_operator_id'

export function KillSwitchButton({ disabled = false }: { disabled?: boolean } = {}) {
  const [operatorId, setOperatorId] = useState<string>(() =>
    sessionStorage.getItem(OPERATOR_KEY) ?? '',
  )
  const [confirming, setConfirming] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activated, setActivated] = useState(false)

  const handleSaveOperator = (id: string) => {
    setOperatorId(id.trim())
    sessionStorage.setItem(OPERATOR_KEY, id.trim())
    setError(null)
  }

  const handleConfirm = async () => {
    if (!operatorId) {
      setError('Ingresa tu ID de operador antes de activar el kill switch')
      return
    }
    setConfirming(false)
    setError(null)
    setLoading(true)
    try {
      const response: KillSwitchResponse = await activateKillSwitch({
        operator_id: operatorId,
      })
      setActivated(true)
      console.log('[kintsugi] Kill switch activado:', response)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo activar el kill switch',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-1 px-3 py-2 border-b border-line bg-sidebar">
      <div className="flex items-center gap-2">
        <input
          value={operatorId}
          onChange={(e) => handleSaveOperator(e.target.value)}
          placeholder="ID operador"
          disabled={disabled || activated}
          className="flex-1 bg-raised border border-line text-[10px] text-ink rounded px-2 py-1 focus:outline-none focus:border-gold"
        />
        {activated ? (
          <span className="text-[10px] text-ok">Token guardado</span>
        ) : null}
      </div>

      {activated ? (
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-attack" />
          <span className="text-[11px] font-semibold text-attack">
            Kill switch activado
          </span>
        </div>
      ) : (
        <>
          <button
            onClick={() => setConfirming(true)}
            disabled={disabled || loading || !operatorId}
            className={`w-full py-2 text-[11px] font-semibold rounded transition-colors
              ${disabled || loading || !operatorId
                ? 'bg-muted text-ink-2 cursor-not-allowed'
                : 'bg-attack text-white hover:bg-attack/90 focus:outline-none focus:ring-2 focus:ring-attack'}`}
          >
            {loading ? 'Activando…' : 'Kill Switch'}
          </button>
          {confirming && (
            <div className="mt-1 p-2 bg-card border border-line rounded text-sm space-y-2">
              <p className="text-[11px] text-ink">
                ¿Seguro que quieres activar el kill switch? Detendrá todos los runs activos.
              </p>
              <div className="flex items-end gap-2">
                <button
                  onClick={() => setConfirming(false)}
                  className="px-2 py-1 text-[11px] text-ink-2 hover:bg-raised rounded transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirm}
                  className="px-2 py-1 text-[11px] font-semibold text-attack hover:bg-attack/10 rounded transition-colors"
                >
                  Activar
                </button>
              </div>
            </div>
          )}
          {error && (
            <p className="text-[10px] text-attack mt-1">{error}</p>
          )}
        </>
      )}
    </div>
  )
}
