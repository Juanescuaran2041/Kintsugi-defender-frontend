import { useEffect, useRef, useState } from 'react'
import { isMock } from '../api/client'
import { useChat } from './useChat'

export function Assistant({ runId, visible }: { runId: string | null; visible: boolean }) {
  const { messages, pending, error, send } = useChat(runId)
  const [draft, setDraft] = useState('')
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (visible && log.current) log.current.scrollTop = log.current.scrollHeight
  }, [visible, messages, pending, error])

  return (
    <div className={visible ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
      <div ref={log} role="log" aria-label="Conversación" className="min-h-0 flex-1 space-y-3 overflow-auto p-4 text-[13px]">
        {!runId ? <p>Selecciona un run para consultar sus resultados.</p> :
          !messages.length && !pending && (
            <div>
              <p className="font-medium">Consulta los resultados de este run</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {['¿Qué ocurrió?', '¿Cómo cambió el puntaje?'].map((question) => (
                  <button key={question} type="button" className="rounded-lg border border-line px-3 py-2 hover:bg-raised"
                    onClick={() => { setDraft(question); input.current?.focus() }}>{question}</button>
                ))}
              </div>
            </div>
          )}
        {messages.map(({ role, content }, i) => (
          <div key={i} className="grid grid-cols-[80px_1fr] gap-2">
            <b className={role === 'user' ? 'text-ink-2' : 'text-defend'}>{role === 'user' ? 'Tú' : 'Asistente'}</b>
            <p className="whitespace-pre-wrap wrap-anywhere">{content}</p>
          </div>
        ))}
        {pending && <p className="wrap-anywhere text-ink-2">{pending} · Consultando…</p>}
        {error && <p role="alert" className="text-attack">{error}</p>}
      </div>
      <form className="border-t border-line p-3" onSubmit={async (event) => {
        event.preventDefault()
        if (await send(draft)) setDraft('')
        input.current?.focus()
      }}>
        <div className="flex gap-2">
          <input ref={input} value={draft} onChange={(event) => setDraft(event.target.value)}
            aria-label="Pregunta sobre el run" placeholder="Pregunta por los resultados…" maxLength={1000}
            disabled={!runId} readOnly={!!pending} autoComplete="off"
            className="min-w-0 flex-1 rounded-lg border border-line bg-page px-3 py-2" />
          <button disabled={!runId || !draft.trim() || !!pending}
            className="rounded-lg bg-gold px-4 font-medium text-sidebar disabled:opacity-50">Enviar</button>
        </div>
        <p className="mt-2 text-xs text-ink-2">
          {isMock ? 'Respuestas simuladas. Sin conexión al modelo.' : 'Puede intervenir un proveedor externo. Evita compartir secretos.'}
        </p>
      </form>
    </div>
  )
}
