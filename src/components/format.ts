import type { RunStatus, TechniqueOutcome } from '../types/api-types'

export const STATUS_LABELS: Record<RunStatus, string> = {
  pending: 'Pendiente',
  attacking: 'Atacando',
  investigating: 'Investigando',
  awaiting_approval: 'Esperando aprobación',
  applying: 'Aplicando',
  reattacking: 'Reatacando',
  scoring: 'Puntuando',
  completed: 'Completado',
  interrupted: 'Interrumpido',
  failed: 'Fallido',
}

export const OUTCOME_LABELS: Record<TechniqueOutcome, string> = {
  success: 'Éxito',
  blocked: 'Bloqueada',
  detected: 'Detectada',
  error: 'Error',
}

export const TECHNIQUE_NAMES: Record<string, string> = {
  'T1078.004': 'Clave IAM filtrada',
  'T1087.004': 'Descubrir cuentas',
  T1526: 'Descubrir servicios',
  T1530: 'Leer datos en S3',
  'T1098.001': 'Escalar privilegios',
}

/** Nombre del operador en la cadena de custodia. Nunca el token. */
export const OPERATOR_ID = 'operador'

export const hora = (iso: string) => new Date(iso).toLocaleTimeString('es-MX', { hour12: false })
