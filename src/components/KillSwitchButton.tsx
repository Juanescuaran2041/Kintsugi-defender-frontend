import { useRef, useState } from 'react'
import { activateKillSwitch } from '../api/client'
import { isTerminal, useDashboard } from '../context/dashboard'
import { OPERATOR_ID } from './format'

export function KillSwitchButton() {
  const { state } = useDashboard()
  const status = state.runStatusCache[state.selectedRunId ?? '']?.status
  const dialog = useRef<HTMLDialogElement>(null)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const stop = async () => {
    dialog.current?.close()
    setSent(true)
    setError(null)
    try {
      await activateKillSwitch({ operator_id: OPERATOR_ID })
    } catch (err) {
      setSent(false)
      setError(err instanceof Error ? err.message : 'No se pudo detener la ejecución')
    }
  }

  const danger = 'h-10 rounded-lg border border-attack px-3 font-semibold text-attack transition-colors hover:bg-attack/10'

  return (
    <div>
      <button
        type="button"
        className={`${danger} w-full disabled:cursor-default disabled:opacity-50`}
        disabled={!status || isTerminal(status) || sent}
        onClick={() => dialog.current?.showModal()}
      >
        {sent ? 'Detención solicitada' : 'Detener ejecución'}
      </button>
      {error && <p role="alert" className="mt-2 text-[13px] text-attack">{error}</p>}
      <dialog
        ref={dialog}
        className="m-auto w-90 rounded-xl border border-line bg-card p-6 text-ink backdrop:bg-sidebar/80"
      >
        <h2 className="mb-2 text-[13px] font-semibold">Detener la ejecución activa</h2>
        <p className="mb-4 text-[13px] text-ink-2">
          El atacante se detiene antes del siguiente paso y el run queda como interrumpido.
        </p>
        <div className="flex gap-2">
          <button type="button" className="h-10 flex-1 rounded-lg border border-line bg-raised" onClick={() => dialog.current?.close()}>
            Cancelar
          </button>
          <button type="button" className={`${danger} flex-1`} onClick={stop}>
            Detener
          </button>
        </div>
      </dialog>
    </div>
  )
}
