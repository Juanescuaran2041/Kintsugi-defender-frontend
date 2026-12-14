import { useDashboard } from '../context/dashboard'
import type { TechniqueOutcome, TechniqueResult } from '../types/api-types'
import { OUTCOME_LABELS, TECHNIQUE_NAMES } from './format'
import { Seam } from './Seam'

const TONE: Record<TechniqueOutcome, string> = {
  success: 'text-attack',
  blocked: 'text-ok',
  detected: 'text-ok',
  error: 'text-muted',
}

const PENDING: TechniqueResult[] = Object.keys(TECHNIQUE_NAMES).map((id) => ({
  id,
  inicial: null,
  reataque: null,
  explicacion: null,
}))

const label = (outcome: TechniqueOutcome | null) => (outcome ? OUTCOME_LABELS[outcome] : 'Sin ejecutar')

export function AttackMatrix() {
  const { state } = useDashboard()
  const tecnicas = state.runStatusCache[state.selectedRunId ?? '']?.tecnicas ?? PENDING

  return (
    <section aria-label="Cadena de técnicas MITRE ATT&CK">
      <h2 className="mb-2 text-[13px] font-semibold">Cadena de ataque</h2>
      <ol className="grid grid-cols-5 gap-2">
        {tecnicas.map((t) => {
          const last = t.reataque ?? t.inicial
          const changed = t.reataque !== null && t.reataque !== t.inicial
          return (
            <li
              key={t.id}
              title={t.explicacion ?? undefined}
              className={`min-w-0 rounded-xl border bg-card p-3 ${last === 'success' ? 'border-attack/50' : 'border-line'}`}
            >
              <span className="font-mono text-xs">{t.id}</span>
              <p className="mt-1 mb-2 h-8 text-[13px] leading-4">{TECHNIQUE_NAMES[t.id] ?? t.id}</p>
              <p className="text-xs text-muted">
                {changed && `${label(t.inicial)} → `}
                <span className={last ? TONE[last] : undefined}>{label(last)}</span>
              </p>
              <Seam className={`mt-1 h-3 w-full ${changed ? '' : 'invisible'}`} />
            </li>
          )
        })}
      </ol>
    </section>
  )
}
