import { useState } from 'react'
import { askRun } from '../api/client'
import type { ChatMessage } from '../types/api-types'

export function useChat(runId: string | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [pending, setPending] = useState('')
  const [error, setError] = useState('')

  async function send(text: string) {
    const message = text.trim()
    if (!runId || !message || message.length > 1000 || pending) return false
    setPending(message)
    setError('')
    try {
      const answer = await askRun(runId, { message, history: messages.slice(-6) })
      setMessages([...messages, { role: 'user', content: message }, { role: 'assistant', content: answer }])
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo consultar el asistente.')
      return false
    } finally {
      setPending('')
    }
  }

  return { messages, pending, error, send }
}
