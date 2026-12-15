/** Backend simulado (VITE_MOCK=1): un run que avanza solo según el reloj. */
import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import type {
  DecisionAtacante,
  RecommendationItem,
  RunStatus,
  TechniqueOutcome,
  TechniqueResult,
  TimelineEntry,
  Veredicto,
} from '../types/api-types'

interface MockRun {
  id: string
  createdAt: number
  decidedAt?: number
  interruptedAt?: number
  recommendations: RecommendationItem[]
}

const STEP = 2000 // una técnica cada 2 s
const TECHNIQUES = [
  ['T1078.004', 'GetCallerIdentity', 'El atacante comprueba que la clave filtrada funciona'],
  ['T1087.004', 'ListUsers', 'Enumera los usuarios IAM de la cuenta'],
  ['T1526', 'ListBuckets', 'Busca servicios y datos disponibles'],
  ['T1530', 'GetObject', 'Lee un objeto del bucket señuelo'],
  ['T1098.001', 'AttachUserPolicy', 'Intenta darse más permisos y recibe AccessDenied'],
] as const

const recommendations = (): RecommendationItem[] => [
  {
    rec_id: 'rec-1',
    tipo: 'politica_iam',
    descripcion: 'Negar la lectura del bucket señuelo al usuario filtrado',
    justificacion: 'La clave filtrada leyó un objeto del bucket',
    evidencia_event_ids: ['evt-4'],
    cambio_concreto: '{"Effect":"Deny","Action":"s3:GetObject","Resource":"arn:aws:s3:::decoy/*"}',
    nivel_riesgo: 'critico',
    estado: 'pendiente',
  },
  {
    rec_id: 'rec-2',
    tipo: 'alarma',
    descripcion: 'Alarma ante AttachUserPolicy denegado',
    justificacion: 'Hubo un intento de escalar privilegios',
    evidencia_event_ids: ['evt-5'],
    cambio_concreto: '{"eventName":"AttachUserPolicy","errorCode":"AccessDenied"}',
    nivel_riesgo: 'medio',
    estado: 'pendiente',
  },
]

function statusOf(run: MockRun, now: number): RunStatus {
  if (run.interruptedAt) return 'interrupted'
  if (run.decidedAt) {
    const t = now - run.decidedAt
    return t < 3000 ? 'applying' : t < 9000 ? 'reattacking' : t < 11000 ? 'scoring' : 'completed'
  }
  const t = now - run.createdAt
  return t < 5 * STEP ? 'attacking' : t < 7 * STEP ? 'investigating' : 'awaiting_approval'
}

const executed = (run: MockRun, now: number) =>
  Math.min(5, Math.floor(((run.interruptedAt ?? now) - run.createdAt) / STEP))

const approved = (run: MockRun, id: string) =>
  run.recommendations.some((r) => r.rec_id === id && (r.estado === 'aprobada' || r.estado === 'aplicada'))

function techniques(run: MockRun, now: number): TechniqueResult[] {
  const done = statusOf(run, now) === 'completed'
  return TECHNIQUES.map(([id, , explicacion], i) => {
    const ran = i < executed(run, now)
    const inicial: TechniqueOutcome | null = !ran ? null : id === 'T1098.001' ? 'blocked' : 'success'
    let reataque: TechniqueOutcome | null = done ? inicial : null
    if (done && id === 'T1530' && approved(run, 'rec-1')) reataque = 'blocked'
    if (done && id === 'T1098.001' && approved(run, 'rec-2')) reataque = 'detected'
    return { id, inicial, reataque, explicacion: ran ? explicacion : null }
  })
}

const scores = (run: MockRun) => ({
  before: 23,
  after: 23 + (approved(run, 'rec-1') ? 14 : 0) + (approved(run, 'rec-2') ? 7 : 0),
})

const decisiones = (run: MockRun, now: number): DecisionAtacante[] => {
  const done = statusOf(run, now) === 'completed'
  const n = done ? TECHNIQUES.length : executed(run, now)
  const lista: DecisionAtacante[] = TECHNIQUES.slice(0, n).map(([id, , explicacion], i) => {
    const paso = i + 1
    const inicial: TechniqueOutcome | null = id === 'T1098.001' ? 'blocked' : 'success'
    return {
      paso,
      fase: 'initial',
      observacion: `Evalúa si ${id} es ejecutable en el laboratorio`,
      razonamiento: explicacion ?? id,
      tecnica_propuesta: id,
      aceptada: true,
      motivo_rechazo: null,
      origen: 'llm' as const,
      resultado: inicial,
      timestamp: new Date(run.createdAt + (i + 1) * STEP).toISOString(),
    }
  })
  // Ejemplo de propuesta rechazada en reattack (D11: la consola muestra tambien las rechazadas).
  if (done) {
    lista.push({
      paso: n + 1,
      fase: 'reattack',
      observacion: 'Intento de repetir la técnica de clave filtrada tras aplicar remediaciones',
      razonamiento: 'El atacante volvió a probar T1078.004 después de aplicar las acciones de defensa',
      tecnica_propuesta: 'T1078.004',
      aceptada: false,
      motivo_rechazo: 'ya_ejecutada_en_fase',
      origen: 'llm' as const,
      resultado: null,
      timestamp: new Date(run.createdAt + (n + 1) * STEP).toISOString(),
    })
  }
  return lista
}

const veredicto = (run: MockRun, now: number): Veredicto | null => {
  if (statusOf(run, now) !== 'completed') return null
  const bloqueada = TECHNIQUES.some(([id]) => id === 'T1098.001')
  const resultado: Veredicto['resultado'] = bloqueada ? 'intento_bloqueado' : 'compromiso_confirmado'
  return {
    resultado,
    severidad: bloqueada ? 'medio' : 'alto',
    resumen: bloqueada
      ? 'El ataque fue contenido: la técnica de escalada de privilegios quedó bloqueada.'
      : 'Se confirmaron indicadores de compromiso en el laboratorio.',
    tecnicas: TECHNIQUES.map(([id]) => id),
    evidencia_event_ids: ['evt-4', 'evt-5'],
  }
}

const timeline = (run: MockRun, now: number): TimelineEntry[] =>
  TECHNIQUES.slice(0, executed(run, now)).map(([id, event, explicacion], i) => ({
    hallazgo_id: `hal-${i + 1}`,
    event_id: `evt-${i + 1}`,
    timestamp: new Date(run.createdAt + (i + 1) * STEP).toISOString(),
    event_name: event,
    source_ip: '203.0.113.42',
    user_agent: 'aws-sdk-python/1.34.0',
    tecnica_mitre: id,
    descripcion: explicacion,
  }))

export function createMockAdapter(now: () => number = Date.now): AxiosAdapter {
  const runs = new Map<string, MockRun>()

  return async (config: InternalAxiosRequestConfig) => {
    const reply = (status: number, data: unknown): AxiosResponse => {
      const response = { status, data, statusText: '', headers: {}, config }
      if (status >= 400) throw new AxiosError('mock', 'ERR_BAD_REQUEST', config, undefined, response)
      return response
    }
    const fail = (status: number, error: string, message: string) => reply(status, { error, message })
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : {}
    const [root, runId, action, recId, decision] = (config.url ?? '').split('/').filter(Boolean)
    const at = now()

    if (root === 'killswitch') {
      for (const r of runs.values()) if (statusOf(r, at) !== 'completed') r.interruptedAt ??= at
      return reply(200, {
        killswitch: 'activated',
        activated_at: new Date(at).toISOString(),
        operator_id: body.operator_id,
      })
    }
    if (!runId) {
      const id = `mock-${at.toString(36)}-${runs.size}`
      runs.set(id, { id, createdAt: at, recommendations: recommendations() })
      return reply(202, {
        run_id: id,
        execution_arn: `arn:mock:${id}`,
        status: 'pending',
        created_at: new Date(at).toISOString(),
      })
    }

    const run = runs.get(runId)
    if (!run) return fail(404, 'NOT_FOUND', `Run '${runId}' no encontrado`)
    const status = statusOf(run, at)
    const done = status === 'completed'

    if (action === 'chat' && config.method === 'post') {
      const question = typeof body?.message === 'string' ? body.message.trim() : ''
      if (!question || question.length > 1000) return fail(400, 'VALIDATION_ERROR', 'Pregunta inválida')
      const { before, after } = scores(run)
      const summary = veredicto(run, at)?.resumen
      const score = done ? `El puntaje pasó de ${before} a ${after}.` : 'El puntaje está pendiente.'
      const pending = run.recommendations.filter((r) => r.estado === 'pendiente').length
      const details = status === 'awaiting_approval'
        ? `Quedan ${pending} recomendaciones por decidir.`
        : summary ?? `Se registraron ${timeline(run, at).length} eventos en esta ejecución.`
      return reply(200, { answer: /puntaje|puntuación|score/i.test(question) ? score : `${details} ${score}` })
    }
    if (action === 'status') {
      return reply(200, {
        run_id: run.id,
        execution_arn: `arn:mock:${run.id}`,
        status,
        mode: 'replay',
        created_at: new Date(run.createdAt).toISOString(),
        updated_at: new Date(at).toISOString(),
        score_before: done ? scores(run).before : null,
        score_after: done ? scores(run).after : null,
        tecnicas: techniques(run, at),
        decisiones: decisiones(run, at),
        veredicto: veredicto(run, at),
      })
    }
    if (action === 'timeline') return reply(200, { run_id: run.id, timeline: timeline(run, at) })
    if (action === 'recommendations' && !recId) {
      const visible = ['pending', 'attacking', 'investigating'].includes(status) ? [] : run.recommendations
      const applied = ['reattacking', 'scoring', 'completed'].includes(status)
      return reply(200, {
        run_id: run.id,
        recommendations: visible.map((r) => ({
          ...r,
          estado: applied && r.estado === 'aprobada' ? 'aplicada' : r.estado,
        })),
      })
    }
    if (action === 'recommendations') {
      const rec = run.recommendations.find((r) => r.rec_id === recId)
      if (!rec) return fail(404, 'NOT_FOUND', 'Recomendación no encontrada')
      if (rec.estado !== 'pendiente') return fail(409, 'ALREADY_DECIDED', 'La recomendación ya tiene una decisión')
      rec.estado = decision === 'approve' ? 'aprobada' : 'rechazada'
      if (run.recommendations.every((r) => r.estado !== 'pendiente')) run.decidedAt = at
      return reply(200, {
        rec_id: rec.rec_id,
        estado: rec.estado,
        operator_id: body.operator_id,
        decision_timestamp: new Date(at).toISOString(),
      })
    }
    if (action === 'verify-evidence') {
      if (!done) return fail(404, 'NOT_FOUND', 'Aún no hay evidencia sellada')
      const sha = 'a1b2c3d4e5f60718293a4b5c6d7e8f901a2b3c4d5e6f708192a3b4c5d6e79f0e'
      return reply(200, {
        run_id: run.id,
        evidencia_id: 'ev-1',
        sha256_stored: sha,
        sha256_calculated: sha,
        integrity: 'ok',
        sealed_at: new Date(at).toISOString(),
      })
    }
    if (action === 'score') {
      if (!done) return fail(404, 'SCORE_NOT_READY', 'El run aún no ha completado el ciclo')
      const { before, after } = scores(run)
      return reply(200, {
        run_id: run.id,
        score_before: before,
        score_after: after,
        delta: after - before,
        breakdown: { cobertura: 40, reduccion: 25, deteccion: 90 },
      })
    }
    return fail(404, 'NOT_FOUND', 'Ruta desconocida')
  }
}
