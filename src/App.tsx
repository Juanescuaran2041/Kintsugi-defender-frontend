import { Section } from './components/Section'
import { RunList } from './components/RunList'
import { ScoreGauge } from './components/ScoreGauge'
import { KillSwitchButton } from './components/KillSwitchButton'
import { DashboardProvider } from './context/DashboardProvider'

const Empty = ({ text }: { text: string }) => <p className="text-[13px] text-ink-2">{text}</p>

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
            <ScoreGauge />
          </Section>
        </nav>
        <main className="flex min-h-0 flex-col">
          <Section title="Cadena de ataque">
            <Empty text="Selecciona un run" />
          </Section>
          <Section title="Consola" className="min-h-0 flex-1 overflow-auto">
            <Empty text="Sin actividad" />
          </Section>
        </main>
        <aside className="flex min-h-0 flex-col border-l border-line">
          <Section title="Línea de tiempo">
            <Empty text="Sin eventos" />
          </Section>
          <Section title="Recomendaciones" className="min-h-0 flex-1 overflow-auto">
            <Empty text="Sin recomendaciones" />
          </Section>
          <Section title="Evidencia">
            <Empty text="Aún no hay paquete sellado" />
          </Section>
        </aside>
      </div>
    </DashboardProvider>
  )
}

export default App
