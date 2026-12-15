/** Contrato de la API (design.md) más `tecnicas` (decisión D1). */

export type RunStatus =
  | 'pending'
  | 'attacking'
  | 'investigating'
  | 'awaiting_approval'
  | 'applying'
  | 'reattacking'
  | 'scoring'
  | 'completed'
  | 'interrupted'
  | 'failed'

export type RunMode = 'live' | 'replay'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatRequest {
  message: string
  history: ChatMessage[]
}

export interface CreateRunRequest {
  mode?: RunMode
}

export interface CreateRunResponse {
  run_id: string
  execution_arn: string
  status: RunStatus
  created_at: string
}

export type TechniqueOutcome = 'success' | 'blocked' | 'detected' | 'error'

/** `null` significa que la técnica aún no se ha ejecutado en esa fase. */
export interface TechniqueResult {
  id: string
  inicial: TechniqueOutcome | null
  reataque: TechniqueOutcome | null
  explicacion: string | null
}

export interface RunStatusResponse {
  run_id: string
  execution_arn: string
  status: RunStatus
  mode: RunMode
  created_at: string
  updated_at: string
  score_before: number | null
  score_after: number | null
  tecnicas: TechniqueResult[]
  decisiones?: DecisionAtacante[]
  veredicto?: Veredicto | null
}

export interface DecisionAtacante {
  paso: number
  fase: string
  observacion: string
  razonamiento: string
  tecnica_propuesta: string
  aceptada: boolean
  motivo_rechazo?: string | null
  origen: 'llm' | 'fallback'
  resultado?: string | null
  timestamp: string
}

export interface Veredicto {
  resultado: 'compromiso_confirmado' | 'intento_bloqueado' | 'sin_evidencia'
  severidad: string
  resumen: string
  tecnicas: string[]
  evidencia_event_ids: string[]
}

export interface TimelineEntry {
  hallazgo_id: string
  event_id: string
  timestamp: string
  event_name: string
  source_ip: string
  user_agent: string
  tecnica_mitre: string
  descripcion: string
}

export interface TimelineResponse {
  run_id: string
  timeline: TimelineEntry[]
}

export type RecommendationType = 'politica_iam' | 'regla_deteccion' | 'alarma'
export type RiskLevel = 'critico' | 'alto' | 'medio' | 'bajo'
export type RecommendationStatus = 'pendiente' | 'aprobada' | 'rechazada' | 'aplicada'

export interface RecommendationItem {
  rec_id: string
  tipo: RecommendationType
  descripcion: string
  justificacion: string
  evidencia_event_ids: string[]
  cambio_concreto: string
  nivel_riesgo: RiskLevel
  estado: RecommendationStatus
}

export interface RecommendationsResponse {
  run_id: string
  recommendations: RecommendationItem[]
}

export interface ApproveRequest {
  operator_id: string
}

export interface RejectRequest {
  operator_id: string
  reason?: string
}

export interface DecisionResponse {
  rec_id: string
  estado: 'aprobada' | 'rechazada'
  operator_id: string
  decision_timestamp: string
}

export interface VerifyEvidenceResponse {
  run_id: string
  evidencia_id: string
  sha256_stored: string
  sha256_calculated: string
  integrity: 'ok'
  sealed_at: string
}

/** Cuerpo del 422 de verify-evidence. */
export interface EvidenceTamperedBody {
  error: 'EVIDENCE_TAMPERED'
  message: string
  sha256_stored: string
  sha256_calculated: string
}

export interface KillSwitchRequest {
  operator_id: string
  reason?: string
}

export interface KillSwitchResponse {
  killswitch: 'activated'
  activated_at: string
  operator_id: string
}

export interface ScoreResponse {
  run_id: string
  score_before: number
  score_after: number
  delta: number
  breakdown: {
    cobertura: number
    reduccion: number
    deteccion: number
  }
}
