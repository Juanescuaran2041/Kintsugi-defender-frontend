import { useDashboard } from '../context/dashboard'

const OUTCOME_COLORS: Record<string, string> = {
  success: 'text-attack',
  blocked: 'text-ok',
  detected: 'text-ok',
  error: 'text-muted',
  null: 'text-muted',
}

const OUTCOME_LABELS: Record<string, string> = {
  success: 'Éxito',
  blocked: 'Bloqueada',
  detected: 'Detectada',
  error: 'Error',
  null: 'Sin ejecutar',
}

export function AttackMatrix() {
  const { state } = useDashboard()
  const { selectedRunId, runStatusCache } = state
  const status = runStatusCache[selectedRunId ?? '']

  if (!selectedRunId || !status?.tecnicas) {
    return (
      <div className="px-4 py-2 border-b border-line bg-sidebar">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-muted" />
          <span className="text-ink-2">Selecciona un run</span>
        </div>
      </div>
    )
  }

  return (
    <section className="flex flex-col h-full border border-line rounded-lg bg-sidebar">
      <div className="flex items-center justify-between border-b border-line bg-sidebar px-4 py-2">
        <h2 className="text-[12px] font-semibold">Cadena de ataque</h2>
      </div>
      <div className="grid grid-cols-5 gap-2 p-4">
        {status.tecnicas.map((tecnica) => (
          <div
            key={tecnica.id}
            className="border border-line rounded-lg bg-card p-3 min-w-0"
          >
            <div className="text-[10px] font-mono text-ink mb-1">{tecnica.id}</div>
            <div className="text-[11px] font-semibold text-ink-2 leading-tight mb-2" style={{ lineHeight: '16px', height: '32px' }}>
              {tecnica.id === 'T1078.004' ? 'Clave IAM filtrada' : tecnica.id === 'T1087.004' ? 'Listar usuarios' : tecnica.id === 'T1526' ? 'Descubrir buckets' : tecnica.id === 'T1530' ? 'Leer datos S3' : 'Escalar privilegios'}
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-ink-2">Inicial</span>
                <span className={`font-mono ${OUTCOME_COLORS[tecnica.inicial ?? 'null']}`}>
                  {OUTCOME_LABELS[tecnica.inicial ?? 'null']}
                </span>
              </div>
              {tecnica.reataque !== null ? (
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-ink-2">Reataque</span>
                  <span className={`font-mono ${OUTCOME_COLORS[tecnica.reataque]}`}>
                    {OUTCOME_LABELS[tecnica.reataque]}
                  </span>
                </div>
              ) : null}
            </div>
            {tecnica.explicacion && (
              <div className="mt-2 text-[10px] text-muted" style={{ lineHeight: '14px' }}>
                {tecnica.explicacion}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
