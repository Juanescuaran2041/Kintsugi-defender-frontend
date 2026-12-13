import { Section } from './components/Section'
import { RunList } from './components/RunList'
import { KillSwitchButton } from './components/KillSwitchButton'
import { LiveConsole } from './components/LiveConsole'
import { AttackMatrix } from './components/AttackMatrix'
import { Timeline } from './components/Timeline'
import { RecommendationList } from './components/RecommendationList'
import { EvidenceVerifier } from './components/EvidenceVerifier'
import { Verdict } from './components/Verdict'
import { DashboardProvider } from './context/DashboardProvider'
import { useDashboard } from './context/dashboard'

/** Layout de tres paneles. Los componentes llegan en los grupos F1–F3. */
function App() {
  const { state } = useDashboard()
  const { selectedRunId, runStatusCache } = state
  const status = runStatusCache[selectedRunId ?? '']
  const scoreBefore = status?.score_before ?? null
  const scoreAfter = status?.score_after ?? null
  const delta = scoreBefore !== null && scoreAfter !== null
    ? scoreAfter - scoreBefore
    : null

  return (
    <DashboardProvider>
      <div className="grid h-screen grid-cols-[240px_1fr_320px] grid-rows-[64px_1fr]">
        <header className="col-span-3 flex items-center justify-between border-b border-line bg-sidebar px-6">
          <h1 className="text-base font-semibold">Kintsugi Defender</h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div>
                <span className="block text-[10px] text-ink-2 uppercase tracking-wider">Antes</span>
                <span className="block text-2xl font-mono font-semibold">{scoreBefore ?? '–'}</span>
              </div>
              <svg className="w-4 h-4 stroke-current text-line" viewBox="0 0 72 16" aria-hidden="true">
                <path d="M0 9 14 7l7 4 11-8 8 9 12-3 6 2 14-3" fill="none" />
              </svg>
              <div>
                <span className="block text-[10px] text-ink-2 uppercase tracking-wider">Después</span>
                <span className={`block text-2xl font-mono font-semibold ${delta != null && delta > 0 ? 'text-ok' : 'text-ink-2'}`}>
                  {scoreAfter ?? '–'}
                </span>
                {delta != null ? (
                  <span className="block text-[10px] text-ink-2 uppercase tracking-wider">{delta > 0 ? `+${delta}` : delta}</span>
                ) : null}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-ink-2 uppercase tracking-wider">Token de operador</span>
              <input
                type="password"
                defaultValue=""
                className="h-8 w-40 rounded border border-line bg-page text-[10px] text-ink px-2 focus:outline-none focus:border-gold"
                placeholder="ID operador"
              />
            </div>
            <KillSwitchButton />
          </div>
        </header>
        <nav aria-label="Runs" className="min-h-0 overflow-auto border-r border-line bg-sidebar">
          <Section title="Runs">
            <RunList />
          </Section>
        </nav>
        <main className="flex min-h-0 flex-col">
          <Section title="Cadena de ataque">
            <AttackMatrix />
          </Section>
          <Section title="Consola" className="min-h-0 flex-1 overflow-auto">
            <LiveConsole />
          </Section>
        </main>
        <aside className="flex min-h-0 flex-col border-l border-line">
          <Section title="Línea de tiempo">
            <Timeline />
          </Section>
          <Section title="Recomendaciones" className="min-h-0 flex-1 overflow-auto">
            <RecommendationList />
          </Section>
          <Section title="Evidencia">
            <EvidenceVerifier />
          </Section>
          <Section title="Veredicto">
            <Verdict />
          </Section>
        </aside>
      </div>
    </DashboardProvider>
  )
}

export default App
