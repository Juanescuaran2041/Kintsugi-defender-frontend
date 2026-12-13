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
