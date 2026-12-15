import { useState } from 'react'
import { askRun } from '../api/client'
import type { ChatMessage, RunStatusResponse } from '../types/api-types'
import { runCommand } from './commands'

interface Turn {
  input: string
  answer: string
  cli: boolean
  question?: string
}

export function useChat(runId: string | null, status?: RunStatusResponse) {
  const [turns, setTurns] = useState<Turn[]>([])
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')

  async function send(text: string, cli: boolean) {
    const input = text.trim()
    if (!input || pending) return false
    let question: string | undefined
    const ask = (message: string) => {
      if (!runId || message.length > 1000) throw new Error('Selecciona un run y escribe hasta 1000 caracteres.')
      question = message
      const history = turns.filter((t) => t.question !== undefined).slice(-3).flatMap<ChatMessage>((t) => [
        { role: 'user', content: t.question! },
        { role: 'assistant', content: t.answer },
      ])
      return askRun(runId, { message, history })
    }
    setPending(input)
    setError('')
    try {
      const answer = await (cli ? runCommand(input, runId, status, ask) : ask(input))
      setTurns([...turns, { input, answer, cli, question }])
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la consulta.')
      return false
    } finally {
      setPending('')
    }
  }

  return { turns, pending, error, send }
}
