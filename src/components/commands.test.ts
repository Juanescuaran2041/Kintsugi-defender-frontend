import { expect, it, vi } from 'vitest'
import { ApiRequestError, getRecommendations, getScore, getTimeline } from '../api/client'
import { HELP, runCommand } from './commands'

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  getTimeline: vi.fn(),
  getScore: vi.fn(),
  getRecommendations: vi.fn(),
}))

it('keeps help and invalid commands local', async () => {
  const ask = vi.fn()
  expect(await runCommand('help', null, undefined, ask)).toBe(HELP)
  for (const command of ['ask ', 'score extra', 'status; help', 'timeline\nscore', 'approve', 'ask ' + 'x'.repeat(1001)]) {
    await expect(runCommand(command, 'r', undefined, ask)).rejects.toThrow()
  }
  await expect(runCommand('score', null, undefined, ask)).rejects.toThrow('Selecciona')
  for (const fn of [ask, getTimeline, getScore, getRecommendations]) expect(fn).not.toHaveBeenCalled()
})

it('uses the run for reads and only calls the model for ask', async () => {
  const ask = vi.fn().mockResolvedValue('Respuesta')
  const run = (command: string) => runCommand(command, 'r', undefined, ask)
  vi.mocked(getTimeline).mockResolvedValue({ run_id: 'r', timeline: [] })
  vi.mocked(getRecommendations).mockResolvedValue({ run_id: 'r', recommendations: [] })
  vi.mocked(getScore).mockRejectedValue(new ApiRequestError('pending', 422, { error: 'SCORE_NOT_READY' }))
  expect(await run('status')).toContain('Estado')
  expect(await run('timeline')).toBe('Sin eventos.')
  expect(await run('recommendations')).toBe('Sin recomendaciones.')
  expect(await run('score')).toBe('Puntaje pendiente.')
  for (const fn of [getTimeline, getScore, getRecommendations]) expect(fn).toHaveBeenCalledWith('r')
  expect(ask).not.toHaveBeenCalled()
  expect(await run('ask ¿Qué pasó?')).toBe('Respuesta')
  expect(ask).toHaveBeenCalledWith('¿Qué pasó?')
})
