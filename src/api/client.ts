import axios, { AxiosError } from 'axios'
import type {
  ApproveRequest,
  ChatRequest,
  CreateRunRequest,
  CreateRunResponse,
  DecisionResponse,
  KillSwitchRequest,
  KillSwitchResponse,
  RecommendationsResponse,
  RejectRequest,
  RunStatusResponse,
  ScoreResponse,
  TimelineResponse,
  VerifyEvidenceResponse,
} from '../types/api-types'
import { createMockAdapter } from './mock'

export const TOKEN_KEY = 'kintsugi_token'

/** Error normalizado: conserva el status y el cuerpo que devolvió la API (D3). */
export class ApiRequestError extends Error {
  readonly status: number | undefined
  readonly data: unknown

  constructor(message: string, status?: number, data?: unknown) {
    super(message)
    this.status = status
    this.data = data
  }
}

const baseURL = import.meta.env.VITE_API_BASE_URL
export const isMock = import.meta.env.VITE_MOCK === '1'

if (!baseURL && !isMock) {
  console.error('[kintsugi] VITE_API_BASE_URL is not defined. Set it and rebuild.')
}

export const api = axios.create({ baseURL, timeout: 10_000 })
if (isMock) api.defaults.adapter = createMockAdapter()

api.interceptors.request.use((config) => {
  if (!baseURL && !isMock) throw new ApiRequestError('La URL de la API no está configurada')
  const token = globalThis.sessionStorage?.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(undefined, (error: unknown) => {
  if (!(error instanceof AxiosError)) return Promise.reject(error)
  const data = error.response?.data as { message?: string } | undefined
  const message =
    data?.message ??
    (error.code === 'ECONNABORTED' ? 'La API tardó demasiado en responder' : 'No se pudo conectar con la API')
  console.error('[kintsugi]', error.config?.method, error.config?.url, error.response?.status ?? error.code)
  return Promise.reject(new ApiRequestError(message, error.response?.status, data))
})

const run = (runId: string) => `/runs/${encodeURIComponent(runId)}`

export async function askRun(runId: string, body: ChatRequest): Promise<string> {
  const { data } = await api.post<{ answer: string }>(`${run(runId)}/chat`, body, { timeout: 30_000 })
  if (typeof data?.answer !== 'string' || !data.answer.trim() || data.answer.length > 2000) {
    throw new ApiRequestError('El asistente devolvió una respuesta inválida.')
  }
  return data.answer.trim()
}

export const createRun = (body: CreateRunRequest = {}) =>
  api.post<CreateRunResponse>('/runs', body).then((r) => r.data)

export const getRunStatus = (runId: string) =>
  api.get<RunStatusResponse>(`${run(runId)}/status`).then((r) => r.data)

export const getTimeline = (runId: string) =>
  api.get<TimelineResponse>(`${run(runId)}/timeline`).then((r) => r.data)

export const getRecommendations = (runId: string) =>
  api.get<RecommendationsResponse>(`${run(runId)}/recommendations`).then((r) => r.data)

export const approveRecommendation = (runId: string, recId: string, body: ApproveRequest) =>
  api
    .post<DecisionResponse>(`${run(runId)}/recommendations/${encodeURIComponent(recId)}/approve`, body)
    .then((r) => r.data)

export const rejectRecommendation = (runId: string, recId: string, body: RejectRequest) =>
  api
    .post<DecisionResponse>(`${run(runId)}/recommendations/${encodeURIComponent(recId)}/reject`, body)
    .then((r) => r.data)

export const verifyEvidence = (runId: string) =>
  api.post<VerifyEvidenceResponse>(`${run(runId)}/verify-evidence`, {}).then((r) => r.data)

export const activateKillSwitch = (body: KillSwitchRequest) =>
  api.post<KillSwitchResponse>('/killswitch', body).then((r) => r.data)

export const getScore = (runId: string) => api.get<ScoreResponse>(`${run(runId)}/score`).then((r) => r.data)

export interface ReviewResult {
  probability: number
  action: string
  explanation: string | null
  synthetic: true
  job: string
  metrics: { train: number; test: number; roc_auc: number }
}

export async function predictReview(body: { mfa_percent: number; unencrypted_percent: number; key_age_days: number }) {
  const { data } = await api.post<ReviewResult>('/review', body, { timeout: 25_000 })
  if (!Number.isFinite(data?.probability) || data.probability < 0 || data.probability > 1 ||
      data.synthetic !== true || typeof data.action !== 'string' || !data.action.trim() ||
      !(data.explanation === null || typeof data.explanation === 'string') ||
      !Number.isFinite(data.metrics?.roc_auc) || typeof data.job !== 'string') {
    throw new ApiRequestError('La predicción recibida no es válida.')
  }
  return data
}
