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

/** Layout de tres paneles. Los componentes llegan en los grupos F1–F3. */
function App() {
  return (
    <DashboardProvider>
      <div className="grid h-screen grid-cols-[240px_1fr_320px] grid-rows-[64px_1fr]">
        <header className="col-span-3 flex items-center justify-between border-b border-line bg-sidebar px-6">
          <h1 className="text-base font-semibold">Kintsugi Defender</h1>
          <KillSwitchButton />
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
