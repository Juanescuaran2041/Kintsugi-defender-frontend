import { useState } from 'react'
import { TOKEN_KEY } from './api/client'
import { AttackMatrix } from './components/AttackMatrix'
import { EvidenceVerifier } from './components/EvidenceVerifier'
import { Help } from './components/Help'
import { KillSwitchButton } from './components/KillSwitchButton'
import { LiveConsole } from './components/LiveConsole'
import { RecommendationList } from './components/RecommendationList'
import { Review } from './components/Review'
import { RunList } from './components/RunList'
import { Seam } from './components/Seam'
import { Timeline } from './components/Timeline'
import { Verdict } from './components/Verdict'
import { useDashboard } from './context/dashboard'

function Score() {
  const { state } = useDashboard()
  const status = state.runStatusCache[state.selectedRunId ?? '']
  const before = status?.score_before ?? null
  const after = status?.score_after ?? null
  const delta = before !== null && after !== null ? after - before : null

  return (
    <div className="flex items-center gap-4" aria-label="Puntaje de defensa">
      <p className="flex items-baseline gap-2">
        <span className="text-[13px] text-ink-2">Antes</span>
        <b className="text-[32px] leading-none font-medium">{before ?? '–'}</b>
      </p>
      <Seam className="h-4 w-18" repaired={delta !== null && delta > 0} />
      <p className="flex items-baseline gap-2">
        <span className="text-[13px] text-ink-2">Después</span>
        <b className="text-[32px] leading-none font-medium">{after ?? '–'}</b>
        <span className="text-[13px] text-ink-2">
          {delta === null ? 'Pendiente' : delta > 0 ? `+${delta}` : delta}
        </span>
      </p>
    </div>
  )
}

function OperatorToken() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? '')
  return (
    <label className="flex items-center gap-2">
      <span className="text-[13px] text-ink-2">Token de operador</span>
      <input
        type="password"
        autoComplete="off"
        value={token}
        onChange={(e) => {
          const value = e.target.value.trim()
          setToken(value)
          sessionStorage.setItem(TOKEN_KEY, value)
        }}
        className="h-8 w-44 rounded-lg border border-line bg-page px-3"
      />
    </label>
  )
}

function App() {
  const { state } = useDashboard()
  // Cada panel reinicia su estado al cambiar de run.
  const key = state.selectedRunId ?? 'ninguno'

  return (
    <div className="grid h-screen grid-cols-[240px_1fr_320px] grid-rows-[64px_1fr]">
      <header className="col-span-3 flex items-center gap-8 border-b border-line bg-sidebar px-6">
        <h1 className="w-46 text-base font-semibold">Kintsugi Defender</h1>
        <Score />
        <Help />
        <OperatorToken />
      </header>
      <nav aria-label="Runs" className="flex min-h-0 flex-col gap-6 overflow-auto border-r border-line bg-sidebar p-4">
        <Review />
        <KillSwitchButton key={key} />
        <RunList />
      </nav>
      <main className="flex min-w-0 min-h-0 flex-col gap-4 px-6 py-4">
        <AttackMatrix />
        <LiveConsole />
      </main>
      <aside className="flex min-h-0 flex-col border-l border-line">
        <div className="max-h-[45%] overflow-auto border-b border-line p-4">
          <Verdict />
          <Timeline key={key} />
        </div>
        <div className="min-h-0 flex-1 overflow-auto border-b border-line p-4">
          <RecommendationList key={key} />
        </div>
        <div className="p-4">
          <EvidenceVerifier key={key} />
        </div>
      </aside>
    </div>
  )
}

export default App
