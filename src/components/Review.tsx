import { useRef, useState } from 'react'
import { isMock, predictReview, TOKEN_KEY, type ReviewResult } from '../api/client'

const fields = [
  ['mfa_percent', 'Cuentas con verificación en dos pasos', '%', 100, 60],
  ['unencrypted_percent', 'Recursos sin cifrar', '%', 100, 25],
  ['key_age_days', 'Antigüedad de la clave más antigua', 'días', 365, 120],
] as const

export function Review() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [result, setResult] = useState<ReviewResult>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function evaluate(form: HTMLFormElement) {
    setError('')
    setResult(undefined)
    if (!sessionStorage.getItem(TOKEN_KEY)) {
      setError('Cierra esta ventana e ingresa el token de operador en la parte superior del panel.')
      return
    }
    const data = new FormData(form)
    setBusy(true)
    try {
      setResult(await predictReview({
        mfa_percent: Number(data.get('mfa_percent')),
        unencrypted_percent: Number(data.get('unencrypted_percent')),
        key_age_days: Number(data.get('key_age_days')),
      }))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo calcular la estimación.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button className="rounded-lg bg-gold px-3 py-2 font-semibold text-page"
        onClick={() => dialog.current?.showModal()}>Predecir riesgo</button>
      <dialog ref={dialog} aria-labelledby="review-title"
        className="m-auto max-h-[90vh] w-215 overflow-auto rounded-xl border border-line bg-card p-7 text-ink backdrop:bg-sidebar/80">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gold">Amazon SageMaker · Revisión preventiva</p>
          <button className="rounded border border-line px-3 py-1" onClick={() => dialog.current?.close()}>Cerrar</button>
        </div>
        <h2 id="review-title" className="mt-3 text-2xl font-semibold">¿La próxima revisión requerirá correcciones?</h2>
        <p className="mt-2 text-ink-2">Modelo educativo entrenado con datos sintéticos. Los valores iniciales son un ejemplo editable. No se inspecciona tu cuenta.</p>
        <div className="mt-6 grid grid-cols-2 gap-7">
          <form onSubmit={(e) => { e.preventDefault(); void evaluate(e.currentTarget) }}
            onChange={() => { setResult(undefined); setError('') }}>
            <fieldset disabled={busy || isMock} className="space-y-4">
              {fields.map(([name, label, unit, max, value]) => (
                <label key={name} className="block">
                  {label}
                  <span className="mt-1 flex items-center gap-3 text-ink-2">
                    <input name={name} type="number" min={0} max={max} step={1} required defaultValue={value}
                      className="w-28 rounded-md border border-line bg-page px-3 py-2 text-base text-ink" />
                    0 a {max} {unit}
                  </span>
                </label>
              ))}
              <button type="submit" className="w-full rounded-lg bg-gold p-3 font-semibold text-page disabled:opacity-60">
                {busy ? 'Calculando…' : 'Calcular y recomendar'}
              </button>
            </fieldset>
          </form>
          <div aria-live="polite" className="border-l border-line pl-6">
            {isMock ? <p>La predicción requiere la API real. El modo simulado está activo.</p> :
              error ? <p role="alert">{error}</p> :
              result ? <>
                <p className="text-ink-2">Probabilidad estimada de correcciones</p>
                <p className="my-2 text-5xl font-semibold text-gold">{(result.probability * 100).toFixed(1).replace('.', ',')} %</p>
                <h3 className="mt-5 mb-1 font-semibold">Siguiente paso</h3>
                <p>{result.action}</p>
                {result.explanation && <><h3 className="mt-4 mb-1 text-gold">Explicación de Amazon Bedrock</h3><p>{result.explanation}</p></>}
                <details className="mt-4 text-xs text-ink-2">
                  <summary className="cursor-pointer">Cómo se evaluó el modelo</summary>
                  <p className="mt-2">Regresión logística en SageMaker Processing. {result.metrics.train} ejemplos de entrenamiento y {result.metrics.test} de prueba. AUC ROC de {result.metrics.roc_auc} sobre datos sintéticos. Sin validación en empresas reales.</p>
                  <p className="mt-1 font-mono">{result.job}</p>
                </details>
              </> : <p className="text-ink-2">{busy ? 'Consultando el modelo y preparando la recomendación…' : 'Ajusta los indicadores y calcula la estimación. Puedes comparar escenarios sin iniciar un ejercicio ni modificar recursos.'}</p>}
          </div>
        </div>
      </dialog>
    </>
  )
}
