import { AxiosError } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'

async function load(env: Record<string, string>) {
  vi.resetModules()
  vi.stubEnv('VITE_API_BASE_URL', env.url ?? '')
  vi.stubEnv('VITE_MOCK', '')
  vi.spyOn(console, 'error').mockImplementation(() => {})
  return import('./client')
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('client', () => {
  it('sends chat to the selected run and rejects empty replies', async () => {
    const client = await load({ url: 'http://api.test' })
    const body = { message: '¿Qué pasó?', history: [] }
    client.api.defaults.adapter = async (config) => {
      expect(config.url).toBe('/runs/r1/chat')
      expect(JSON.parse(config.data)).toEqual(body)
      return { config, data: { answer: ' ' }, status: 200, statusText: '', headers: {} }
    }
    await expect(client.askRun('r1', body)).rejects.toThrow('respuesta inválida')
  })

  it('does not send anything without a base URL', async () => {
    const client = await load({})
    const adapter = vi.fn()
    client.api.defaults.adapter = adapter
    await expect(client.getRunStatus('r1')).rejects.toThrow('no está configurada')
    expect(adapter).not.toHaveBeenCalled()
  })

  it('sends the operator token and keeps status and body on errors', async () => {
    vi.stubGlobal('sessionStorage', { getItem: () => 'secret' })
    const client = await load({ url: 'http://api.test' })
    const body = { error: 'EVIDENCE_TAMPERED', message: 'alterada', sha256_stored: 'a' }
    let authorization: unknown
    client.api.defaults.adapter = async (config) => {
      authorization = config.headers.Authorization
      throw new AxiosError('x', 'ERR', config, undefined, {
        status: 422,
        data: body,
        statusText: '',
        headers: {},
        config,
      })
    }
    await expect(client.verifyEvidence('r1')).rejects.toMatchObject({ status: 422, data: body, message: 'alterada' })
    expect(authorization).toBe('Bearer secret')
  })
})

it('requests a prediction outside the run workflow and rejects a malformed result', async () => {
  const client = await load({ url: 'http://api.test' })
  const input = { mfa_percent: 60, unencrypted_percent: 25, key_age_days: 120 }
  client.api.defaults.adapter = async (config) => {
    expect(config.url).toBe('/review')
    expect(JSON.parse(config.data)).toEqual(input)
    return { config, data: { probability: 1.5 }, status: 200, statusText: '', headers: {} }
  }
  await expect(client.predictReview(input)).rejects.toThrow('no es válida')
})
