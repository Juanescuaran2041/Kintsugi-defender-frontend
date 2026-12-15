import { ApiRequestError, getRecommendations, getScore, getTimeline } from '../api/client'
import type { RunStatusResponse } from '../types/api-types'
import { hora, STATUS_LABELS } from './format'

export const HELP = [
  'help              Ver comandos',
  'status            Estado del run',
  'timeline          Eventos en orden',
  'recommendations   Recomendaciones y decisiones',
  'score             Puntaje antes y después',
  'ask <pregunta>    Consultar al asistente',
].join('\n')

export async function runCommand(
  input: string,
  runId: string | null,
  status: RunStatusResponse | undefined,
  ask: (question: string) => Promise<string>,
): Promise<string> {
  const command = input.trim()
  if (command === 'help') return HELP
  const question = /^ask[ \t]+(.+)$/.exec(command)?.[1]
  if (!question && !['status', 'timeline', 'recommendations', 'score'].includes(command)) {
    throw new Error(`Comando inválido.\n${HELP}`)
  }
  if (!runId) throw new Error('Selecciona un run primero.')
  if (question) {
    if (question.length > 1000) throw new Error('La pregunta supera los 1000 caracteres.')
    return ask(question)
  }
  switch (command) {
    case 'status':
      return status ? STATUS_LABELS[status.status] : 'Estado aún no disponible.'
    case 'timeline': {
      const { timeline } = await getTimeline(runId)
      return timeline.map((e) => `${hora(e.timestamp)}  ${e.event_name} · ${e.tecnica_mitre}`).join('\n') || 'Sin eventos.'
    }
    case 'recommendations': {
      const { recommendations } = await getRecommendations(runId)
      return recommendations.map((r) => `[${r.estado}] ${r.descripcion}`).join('\n') || 'Sin recomendaciones.'
    }
    case 'score': {
      try {
        const score = await getScore(runId)
        return `Antes ${score.score_before} → Después ${score.score_after}`
      } catch (err) {
        if (err instanceof ApiRequestError && (err.data as { error?: string })?.error === 'SCORE_NOT_READY') {
          return 'Puntaje pendiente.'
        }
        throw err
      }
    }
    default:
      throw new Error(HELP)
  }
}
