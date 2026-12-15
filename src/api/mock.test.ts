import axios from 'axios'
import { describe, expect, it } from 'vitest'
import type { RunStatusResponse } from '../types/api-types'
import { createMockAdapter } from './mock'

function setup() {
  let clock = 0
  const http = axios.create({ adapter: createMockAdapter(() => clock) })
  return {
    http,
    wait: (ms: number) => (clock += ms),
    status: (id: string) => http.get<RunStatusResponse>(`/runs/${id}/status`).then((r) => r.data),
  }
}

describe('mock API', () => {
  it('answers for the selected run and rejects missing runs or empty messages', async () => {
    const { http } = setup()
    const { run_id } = (await http.post('/runs', {})).data
    const path = `/runs/${run_id}/chat`
    const body = { message: '¿Cuál es el puntaje?', history: [] }
    expect((await http.post(path, body)).data.answer).toContain('pendiente')
    await expect(http.post(path, { message: ' ' })).rejects.toMatchObject({ response: { status: 400 } })
    await expect(http.post('/runs/missing/chat', body)).rejects.toMatchObject({ response: { status: 404 } })
  })

  it.each([
    ['approve', 44],
    ['reject', 23],
  ])('runs the whole cycle: %s all gives score %i', async (decision, score) => {
    const { http, wait, status } = setup()
    const { run_id: id } = (await http.post('/runs', {})).data
    expect((await status(id)).status).toBe('attacking')
    wait(20_000)
    expect((await status(id)).status).toBe('awaiting_approval')
    for (const rec of ['rec-1', 'rec-2']) await http.post(`/runs/${id}/recommendations/${rec}/${decision}`, {})
    wait(20_000)
    expect(await status(id)).toMatchObject({ status: 'completed', score_before: 23, score_after: score })
  })

  it('stops the active run with the kill switch and 404s unknown runs', async () => {
    const { http, wait, status } = setup()
    const { run_id: id } = (await http.post('/runs', {})).data
    wait(4_000)
    await http.post('/killswitch', {})
    wait(60_000)
    const stopped = await status(id)
    expect(stopped.status).toBe('interrupted')
    expect(stopped.tecnicas.filter((t) => t.inicial)).toHaveLength(2)
    await expect(status('nope')).rejects.toMatchObject({ response: { status: 404 } })
  })
})
