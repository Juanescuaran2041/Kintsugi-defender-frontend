import { useEffect, useRef, useState } from 'react'
import { isMock } from '../api/client'
import { useDashboard } from '../context/dashboard'
import { HELP } from './commands'
import { useChat } from './useChat'

export function Assistant({ view }: { view: string }) {
  const { state } = useDashboard()
  const runId = state.selectedRunId
  const { turns, pending, error, send } = useChat(runId, state.runStatusCache[runId ?? ''])
  const [draft, setDraft] = useState('')
  const [command, setCommand] = useState('')
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const cli = view === 'CLI'
  const value = cli ? command : draft
  const setValue = cli ? setCommand : setDraft
  const entries = turns.filter((turn) => cli ? turn.cli : turn.question !== undefined)

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [view, turns, pending, error])

  if (view === 'Consola') return null
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={log} role="log" aria-label={cli ? 'Resultados CLI' : 'Conversación'}
        className={`min-h-0 flex-1 space-y-4 overflow-auto p-4 ${cli ? 'font-mono text-xs leading-5' : 'text-[13px]'}`}>
        {!entries.length && !pending && (cli ? (
          <pre className="whitespace-pre-wrap text-ink-2">{HELP}</pre>
        ) : !runId ? <p>Selecciona un run para consultar sus resultados.</p> : (
          <div>
            <p className="font-medium">Consulta los resultados de este run</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {['¿Qué ocurrió?', '¿Cómo cambió el puntaje?'].map((question) => (
                <button key={question} type="button" className="rounded-lg border border-line px-3 py-2 hover:bg-raised"
                  onClick={() => { setDraft(question); input.current?.focus() }}>{question}</button>
              ))}
            </div>
          </div>
        ))}
        {entries.map((turn, i) => (
          <div key={i} className="space-y-1 wrap-anywhere">
            <p className="text-ink-2">{cli ? '> ' + turn.input : 'Tú · ' + turn.question}</p>
            <p className="whitespace-pre-wrap">{!cli && <b className="text-defend">Asistente · </b>}{turn.answer}</p>
          </div>
        ))}
        {pending && <p className="wrap-anywhere text-ink-2">{pending} · Consultando…</p>}
        {error && <p role="alert" className="whitespace-pre-wrap text-attack">{error}</p>}
      </div>
      <form className="border-t border-line p-3" onSubmit={async (event) => {
        event.preventDefault()
        if (await send(value, cli)) setValue('')
        input.current?.focus()
      }}>
        <div className="flex gap-2">
          <input ref={input} value={value} onChange={(event) => setValue(event.target.value)}
            aria-label={cli ? 'Comando' : 'Pregunta sobre el run'}
            placeholder={cli ? 'Escribe help para ver los comandos' : 'Pregunta por los resultados…'}
            maxLength={cli ? 1004 : 1000} disabled={!cli && !runId} readOnly={!!pending} autoComplete="off"
            className={`min-w-0 flex-1 rounded-lg border border-line bg-page px-3 py-2 ${cli ? 'font-mono' : ''}`} />
          <button disabled={(!cli && !runId) || !value.trim() || !!pending}
            className="rounded-lg bg-gold px-4 font-medium text-sidebar disabled:opacity-50">Enviar</button>
        </div>
        <p className="mt-2 text-xs text-ink-2">
          {isMock ? 'Respuestas simuladas. Sin conexión al modelo.' : 'Puede intervenir un proveedor externo. Evita compartir secretos.'}
        </p>
      </form>
    </div>
  )
}
