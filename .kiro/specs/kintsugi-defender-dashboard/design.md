# Design Document

> **Revisión 2026-12-12:** la sección *Decisiones* de `tasks.md` prevalece sobre este documento.

## Overview

The Kintsugi Defender Dashboard is a Vite + React + TypeScript SPA that lets a security analyst monitor and control a live purple-team exercise in real time. It has no backend of its own — all state comes from the Python + AWS REST API. The UI uses a three-panel offensive-console aesthetic, Tailwind CSS dark mode, and periodic polling for live updates.

---

## Layout Wireframe

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  TOP BAR                                                                      │
│  [ KINTSUGI DEFENDER ]   Score Before: ░░░░░░░░░  35   →   After: ████████  78│
│  [ delta: +43 ]                                                               │
└──────────────────────────────────────────────────────────────────────────────┘
┌─────────────────┬─────────────────────────────┬─────────────────────────────┐
│  LEFT PANEL     │  CENTER PANEL               │  RIGHT PANEL                │
│                 │                             │                             │
│  [KILL SWITCH]  │  [ Console | ATT&CK ]       │  TIMELINE                   │
│  ───────────    │  ─────────────────────      │  10:31 GetObject T1530      │
│  RUN LIST       │  LIVE CONSOLE (terminal)    │  10:32 ListBuckets T1526    │
│                 │  > [attacker] attacking...  │  10:33 GetCallerIdentity    │
│  ○ run-001      │  > [defender] detecting...  │  ───────────────────────── │
│    attacking    │  > [attacker] T1530 success │                             │
│                 │  ▌ polling...               │  RECOMMENDATIONS            │
│  ○ run-002      │                             │  ┌─────────────────────┐   │
│    completed    │  ATT&CK MATRIX              │  │ Revoke IAM key      │   │
│                 │  T1078.004 ██ red           │  │ [APPROVE] [REJECT]  │   │
│  [+ NEW RUN]    │  T1087.004 ░░ neutral       │  └─────────────────────┘   │
│                 │  T1526     ██ red           │                             │
│                 │  T1530     ██ green         │  EVIDENCE VERIFIER          │
│                 │  T1098.001 ░░ neutral       │  sha256: a1b2c3d4...        │
│                 │                             │  [VERIFY INTEGRITY]         │
└─────────────────┴─────────────────────────────┴─────────────────────────────┘
```

---

## Architecture

### Component Tree

```
App
├── DashboardContext (selectedRunId, runIds, dispatch)
├── TopBar
│   └── ScoreGauge
├── LeftPanel
│   ├── KillSwitchButton
│   └── RunList
│       └── RunListItem[]
├── CenterPanel
│   ├── LiveConsole (tab 1)
│   └── AttackMatrix (tab 2)
└── RightPanel
    ├── Timeline
    │   └── TimelineEvent[]
    ├── RecommendationCard[]
    └── EvidenceVerifier
```

### State Management Strategy

No Redux or Zustand. State lives in two places:

1. **`DashboardContext`** — shared state across panels: `selectedRunId`, `runIds[]`, `runStatusCache` (map of runId → RunStatus response). Provided at the `App` root.
2. **Local component state** — each component owns its own loading/error/data state via `useState` + `useEffect`.

Run IDs are persisted to `localStorage` under the key `kintsugi_run_ids`. On load, the app restores those IDs and fetches their status.

### Polling Strategy

| Data | Endpoint | Interval | Condition |
|---|---|---|---|
| Run status | `GET /runs/{id}/status` | 2 s | Any selected run |
| Timeline events | `GET /runs/{id}/timeline` | 3 s | Run is active (not completed/interrupted/failed) |
| Recommendations | `GET /runs/{id}/recommendations` | 3 s | Run status is `awaiting_approval` |
| Score | `GET /runs/{id}/score` | Once on mount | Run status is `completed` |

All polls use `setInterval` inside a `useEffect` with a cleanup function that calls `clearInterval`. When `selectedRunId` changes, the previous interval is cleared before starting the new one.

### Live Console Log Derivation

There is no `/logs` endpoint. The `LiveConsole` synthesizes log entries from run status transitions polled from `GET /runs/{id}/status`. Each status change produces a timestamped entry. Entries are colored by their implied agent:

- Statuses `attacking`, `reattacking` → agent `attacker` → red (`#ff4444`)
- Statuses `investigating`, `awaiting_approval`, `applying`, `scoring` → agent `defender` → blue (`#00aaff`)
- Statuses `completed`, `interrupted`, `failed` → system → secondary text (`#8b8b8b`)

### ATT&CK Technique Status Derivation

The five fixed techniques have no dedicated API field. Status is derived from the `timeline` response:

- A technique ID present in any `hallazgo.tecnica_mitre` field → `executed` (red)
- If the run has reached `applying` or later AND the technique appears in timeline → `detected` (green)
- Technique ID not present in any timeline entry → `not_executed` (neutral gray)

---

## Components

### `DashboardContext`

```typescript
interface DashboardState {
  selectedRunId: string | null;
  runIds: string[];
  runStatusCache: Record<string, RunStatusResponse>;
}

type DashboardAction =
  | { type: 'SELECT_RUN'; runId: string }
  | { type: 'ADD_RUN'; runId: string }
  | { type: 'UPDATE_STATUS'; runId: string; status: RunStatusResponse };

interface DashboardContextValue {
  state: DashboardState;
  dispatch: React.Dispatch<DashboardAction>;
}
```

---

### `TopBar`

```typescript
interface TopBarProps {
  selectedRunId: string | null;
}
```

Renders the app title and `ScoreGauge`. Fetches score when `selectedRunId` is set and run status is `completed`.

---

### `ScoreGauge`

```typescript
interface ScoreGaugeProps {
  scoreBefore: number | null;
  scoreAfter: number | null;
  delta: number | null;
  isLoading: boolean;
}
```

Renders two large progress bars side by side. When scores are `null`, shows "PENDING" in `#8b8b8b`. Bar fill color: `#00ff41` for after-score, `#ffcc00` for before-score. Delta shown as `+N` in green if positive. Readable at projector distance (minimum `text-2xl` for numeric values, bars at least `h-4`).

---

### `LeftPanel`

```typescript
interface LeftPanelProps {
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
}
```

Contains `KillSwitchButton` at the top (always visible), then `RunList`, then a "New Run" button that calls `POST /runs` and adds the returned `run_id` to context + localStorage.

---

### `KillSwitchButton`

```typescript
interface KillSwitchButtonProps {
  activeRunId: string | null;
  onKilled: () => void;
}

interface KillSwitchState {
  isConfirming: boolean;
  isSubmitting: boolean;
  error: string | null;
}
```

Always rendered. Click opens an inline confirmation dialog (`isConfirming = true`). Confirm calls `POST /killswitch`. While submitting, button is `disabled` and shows a spinner. On success, calls `onKilled`. On error, shows error text below the button. Styled as a large red button: `bg-red-700 hover:bg-red-600 border border-red-500`.

---

### `RunList`

```typescript
interface RunListProps {
  runIds: string[];
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
}

interface RunListItemProps {
  runId: string;
  status: RunStatus | null;
  isSelected: boolean;
  onClick: () => void;
}
```

Renders one `RunListItem` per `runId`. Each item shows the truncated run ID and a colored status badge. Status badge colors match the design system:

| Status | Color |
|---|---|
| `attacking` | red with pulse animation |
| `reattacking` | red with pulse animation |
| `investigating` | blue (`#00aaff`) |
| `awaiting_approval` | yellow blink (`#ffcc00`) |
| `applying` | yellow |
| `scoring` | yellow |
| `completed` | green (`#00ff41`) |
| `interrupted` | gray (`#8b8b8b`) |
| `failed` | gray (`#8b8b8b`) |
| `pending` | gray |

Loading state: spinner while fetching status. Error state: red "ERR" badge on the item.

---

### `CenterPanel`

```typescript
interface CenterPanelProps {
  selectedRunId: string | null;
}
```

Contains two tabs: "CONSOLE" and "ATT&CK". Tabs styled as terminal-style buttons with `border-b border-gray-700`. Active tab has `border-b-2 border-green-400`.

---

### `LiveConsole`

```typescript
interface LogEntry {
  id: string;           // generated uuid
  timestamp: string;    // ISO8601
  agent: 'attacker' | 'defender' | 'system';
  message: string;
  runStatus: RunStatus;
}

interface LiveConsoleProps {
  selectedRunId: string | null;
}

interface LiveConsoleState {
  entries: LogEntry[];
  isPolling: boolean;
  error: string | null;
}
```

Polls `GET /runs/{id}/status` every 2 s. On each response, compares the returned status to the last known status; if different, appends a new `LogEntry`. The component also appends an entry for each poll to show liveness (e.g., "polling... [status: attacking]").

Renders inside a `<div>` with `overflow-y-auto` and `font-mono`. Auto-scrolls on new entries via `useEffect` on `entries.length` calling `containerRef.current.scrollTop = containerRef.current.scrollHeight`.

Attacker entries: `text-red-400`. Defender entries: `text-blue-400`. System entries: `text-gray-500`. Timestamps: `text-gray-600 text-xs`.

A small "●" indicator at the bottom-right pulses green when actively polling, yellow when in error.

---

### `AttackMatrix`

```typescript
type TechniqueStatus = 'not_executed' | 'executed' | 'detected';

interface AttackTechnique {
  id: string;        // e.g. "T1078.004"
  name: string;
  status: TechniqueStatus;
}

interface AttackMatrixProps {
  selectedRunId: string | null;
}

interface AttackMatrixState {
  techniques: AttackTechnique[];
  isLoading: boolean;
  error: string | null;
}
```

The five techniques are defined as a constant in the component (or a shared `constants.ts`):

```typescript
const ATTACK_TECHNIQUES: Omit<AttackTechnique, 'status'>[] = [
  { id: 'T1078.004', name: 'Leaked IAM key' },
  { id: 'T1087.004', name: 'Account discovery' },
  { id: 'T1526',     name: 'Cloud service discovery' },
  { id: 'T1530',     name: 'Data from cloud storage' },
  { id: 'T1098.001', name: 'Privilege escalation' },
];
```

Derives status from the timeline response (fetched via the shared polling hook). Cell styling:

| Status | Background | Text |
|---|---|---|
| `executed` | `bg-red-900 border-red-500` | `text-red-300` |
| `detected` | `bg-green-900 border-green-500` | `text-green-300` |
| `not_executed` | `bg-gray-800 border-gray-700` | `text-gray-500` |

Each cell displays the technique ID in `font-mono text-xs` and name below in `text-gray-400 text-xs`.

---

### `RightPanel`

```typescript
interface RightPanelProps {
  selectedRunId: string | null;
}
```

Stacks `Timeline`, `RecommendationCard` list, and `EvidenceVerifier` vertically with `overflow-y-auto`. Each section has a `border-b border-gray-700` separator and a `text-xs uppercase text-gray-500` section header.

---

### `Timeline`

```typescript
interface TimelineEventItem {
  hallazgo_id: string;
  event_id: string;
  timestamp: string;
  event_name: string;
  source_ip: string;
  user_agent: string;
  tecnica_mitre: string;
  descripcion: string;
}

interface TimelineProps {
  selectedRunId: string | null;
}

interface TimelineState {
  events: TimelineEventItem[];
  isLoading: boolean;
  error: string | null;
}
```

Polls `GET /runs/{id}/timeline` every 3 s when the run is active. New events are merged by `hallazgo_id` to avoid duplicates; displayed in ascending `timestamp` order. Each entry shows timestamp (`text-gray-500 text-xs`), `event_name` in `font-mono text-green-400`, technique ID as a yellow badge, and `descripcion` in `text-gray-300 text-sm`.

---

### `RecommendationCard`

```typescript
interface Recommendation {
  rec_id: string;
  tipo: 'politica_iam' | 'regla_deteccion' | 'alarma';
  descripcion: string;
  justificacion: string;
  evidencia_event_ids: string[];
  cambio_concreto: string;
  nivel_riesgo: 'critico' | 'alto' | 'medio' | 'bajo';
  estado: 'pendiente' | 'aprobada' | 'rechazada' | 'aplicada';
}

interface RecommendationCardProps {
  recommendation: Recommendation;
  runId: string;
  onDecision: (recId: string, newEstado: 'aprobada' | 'rechazada') => void;
}

interface RecommendationCardState {
  isSubmitting: boolean;
  error: string | null;
}
```

The parent component (`RightPanel`) polls `GET /runs/{id}/recommendations` and passes each recommendation as a prop. Approve/Reject buttons:
- Visible and enabled when `estado === 'pendiente'`
- Disabled during `isSubmitting`
- Hidden (replaced by a status badge) when `estado` is `aprobada`, `rechazada`, or `aplicada`

Approve calls `POST /runs/{id}/recommendations/{recId}/approve` with `operator_id: "dashboard-operator"`. Reject calls the reject endpoint. On success, calls `onDecision` to update parent state (optimistic update: immediately set the card's `estado` before the API call completes, revert on error).

Risk level badge colors:
- `critico` → `bg-red-900 text-red-300`
- `alto` → `bg-orange-900 text-orange-300`
- `medio` → `bg-yellow-900 text-yellow-300`
- `bajo` → `bg-gray-700 text-gray-400`

---

### `EvidenceVerifier`

```typescript
type VerificationResult =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'valid'; sealedAt: string; sha256: string }
  | { status: 'tampered'; sha256Stored: string; sha256Calculated: string; message: string }
  | { status: 'error'; message: string };

interface EvidenceVerifierProps {
  selectedRunId: string | null;
}
```

Displays the run ID and a "VERIFY INTEGRITY" button. On click, calls `POST /runs/{id}/verify-evidence`. While `status === 'loading'`, the button is `disabled` with a spinner. On `valid`, shows a green checkmark and "VALID" text with `sealed_at`. On `tampered`, shows a red X and "TAMPERED" with both hash values side by side. On `error`, shows the error message in `text-red-400`.

---

## Data Models — `api-types.ts`

```typescript
// src/types/api-types.ts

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
  | 'failed';

export type RunMode = 'live' | 'replay';

// POST /runs → 202
export interface CreateRunRequest {
  mode?: RunMode;
}

export interface CreateRunResponse {
  run_id: string;
  execution_arn: string;
  status: RunStatus;
  created_at: string; // ISO8601
}

// GET /runs/{runId}/status → 200
export interface RunStatusResponse {
  run_id: string;
  execution_arn: string;
  status: RunStatus;
  mode: RunMode;
  created_at: string;
  updated_at: string;
  score_before: number | null;
  score_after: number | null;
}

// GET /runs/{runId}/timeline → 200
export interface TimelineEntry {
  hallazgo_id: string;
  event_id: string;
  timestamp: string;
  event_name: string;
  source_ip: string;
  user_agent: string;
  tecnica_mitre: string;
  descripcion: string;
}

export interface TimelineResponse {
  run_id: string;
  timeline: TimelineEntry[];
}

// GET /runs/{runId}/recommendations → 200
export type RecommendationType = 'politica_iam' | 'regla_deteccion' | 'alarma';
export type RiskLevel = 'critico' | 'alto' | 'medio' | 'bajo';
export type RecommendationStatus = 'pendiente' | 'aprobada' | 'rechazada' | 'aplicada';

export interface RecommendationItem {
  rec_id: string;
  tipo: RecommendationType;
  descripcion: string;
  justificacion: string;
  evidencia_event_ids: string[];
  cambio_concreto: string;
  nivel_riesgo: RiskLevel;
  estado: RecommendationStatus;
}

export interface RecommendationsResponse {
  run_id: string;
  recommendations: RecommendationItem[];
}

// POST /runs/{runId}/recommendations/{recId}/approve → 200
export interface ApproveRequest {
  operator_id: string;
}

export interface ApproveResponse {
  rec_id: string;
  estado: 'aprobada';
  operator_id: string;
  decision_timestamp: string;
}

// POST /runs/{runId}/recommendations/{recId}/reject → 200
export interface RejectRequest {
  operator_id: string;
  reason?: string;
}

export interface RejectResponse {
  rec_id: string;
  estado: 'rechazada';
  operator_id: string;
  decision_timestamp: string;
}

// POST /runs/{runId}/verify-evidence → 200
export interface VerifyEvidenceResponse {
  run_id: string;
  evidencia_id: string;
  sha256_stored: string;
  sha256_calculated: string;
  integrity: 'ok';
  sealed_at: string;
}

// POST /runs/{runId}/verify-evidence → 422
export interface EvidenceTamperedError {
  error: 'EVIDENCE_TAMPERED';
  message: string;
  sha256_stored: string;
  sha256_calculated: string;
}

// POST /killswitch → 200
export interface KillSwitchRequest {
  operator_id: string;
  reason?: string;
}

export interface KillSwitchResponse {
  killswitch: 'activated';
  activated_at: string;
  operator_id: string;
}

// GET /runs/{runId}/score → 200
export interface ScoreBreakdown {
  coverage_blocked_detected: number;
  blast_radius_reduction: number;
  detection_time_normalized: number;
}

export interface ScoreResponse {
  run_id: string;
  score_before: number;
  score_after: number;
  delta: number;
  breakdown: ScoreBreakdown;
}

// GET /runs/{runId}/score → 404
export interface ScoreNotReadyError {
  error: 'SCORE_NOT_READY';
  message: string;
}

// Generic API error shape
export interface ApiError {
  error: string;
  message: string;
  field?: string;
}
```

---

## HTTP Client — `client.ts`

```typescript
// src/api/client.ts
import axios, { AxiosInstance, AxiosError } from 'axios';
import type {
  CreateRunRequest, CreateRunResponse,
  RunStatusResponse, TimelineResponse,
  RecommendationsResponse, ApproveRequest, ApproveResponse,
  RejectRequest, RejectResponse, VerifyEvidenceResponse,
  KillSwitchRequest, KillSwitchResponse, ScoreResponse,
} from '../types/api-types';

const baseURL = import.meta.env.VITE_API_BASE_URL;

if (!baseURL) {
  console.error(
    '[kintsugi] VITE_API_BASE_URL is not defined. ' +
    'All API requests will fail. Set the environment variable and rebuild.'
  );
}

const api: AxiosInstance = axios.create({
  baseURL: baseURL ?? '',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

// Global error interceptor — normalizes errors for all components
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (!baseURL) {
      return Promise.reject(new Error('API base URL is not configured.'));
    }
    // Normalize to a plain Error with a readable message
    const data = error.response?.data as { message?: string } | undefined;
    const message =
      data?.message ??
      (error.code === 'ECONNABORTED' ? 'Request timed out.' : 'Network error.');
    return Promise.reject(new Error(message));
  }
);

export const createRun = (body: CreateRunRequest = {}): Promise<CreateRunResponse> =>
  api.post<CreateRunResponse>('/runs', body).then((r) => r.data);

export const getRunStatus = (runId: string): Promise<RunStatusResponse> =>
  api.get<RunStatusResponse>(`/runs/${runId}/status`).then((r) => r.data);

export const getTimeline = (runId: string): Promise<TimelineResponse> =>
  api.get<TimelineResponse>(`/runs/${runId}/timeline`).then((r) => r.data);

export const getRecommendations = (runId: string): Promise<RecommendationsResponse> =>
  api.get<RecommendationsResponse>(`/runs/${runId}/recommendations`).then((r) => r.data);

export const approveRecommendation = (
  runId: string, recId: string, body: ApproveRequest
): Promise<ApproveResponse> =>
  api.post<ApproveResponse>(`/runs/${runId}/recommendations/${recId}/approve`, body)
    .then((r) => r.data);

export const rejectRecommendation = (
  runId: string, recId: string, body: RejectRequest
): Promise<RejectResponse> =>
  api.post<RejectResponse>(`/runs/${runId}/recommendations/${recId}/reject`, body)
    .then((r) => r.data);

export const verifyEvidence = (runId: string): Promise<VerifyEvidenceResponse> =>
  api.post<VerifyEvidenceResponse>(`/runs/${runId}/verify-evidence`, {})
    .then((r) => r.data);

export const activateKillSwitch = (body: KillSwitchRequest): Promise<KillSwitchResponse> =>
  api.post<KillSwitchResponse>('/killswitch', body).then((r) => r.data);

export const getScore = (runId: string): Promise<ScoreResponse> =>
  api.get<ScoreResponse>(`/runs/${runId}/score`).then((r) => r.data);
```

---

## Design System

### Color Palette

| Token | Hex | Usage |
|---|---|---|
| `bg-terminal` | `#0d1117` | Root background |
| `green-terminal` | `#00ff41` | Defender actions, success states |
| `red-attacker` | `#ff4444` | Attacker actions, danger states |
| `yellow-warning` | `#ffcc00` | Awaiting approval, medium risk |
| `text-secondary` | `#8b8b8b` | Timestamps, labels, placeholders |
| `blue-defender` | `#00aaff` | Defender console entries |

### Tailwind Configuration

Add to `tailwind.config.ts`:

```typescript
theme: {
  extend: {
    colors: {
      terminal: '#0d1117',
      'green-terminal': '#00ff41',
      'red-attacker': '#ff4444',
      'yellow-warning': '#ffcc00',
      'blue-defender': '#00aaff',
    },
    fontFamily: {
      mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
    },
    animation: {
      'pulse-red': 'pulse 1s cubic-bezier(0.4,0,0.6,1) infinite',
      'blink': 'blink 1s step-end infinite',
    },
    keyframes: {
      blink: {
        '0%, 100%': { opacity: '1' },
        '50%': { opacity: '0' },
      },
    },
  },
}
```

### Layout Constraints

The dashboard uses a CSS Grid layout in `App.tsx`:

```
grid-rows: [topbar 56px] [main 1fr]
grid-cols: [left 240px] [center 1fr] [right 320px]
```

Minimum supported resolution: 1280 × 720. No horizontal overflow at this resolution. No mobile breakpoints required.

---

## Run Management Strategy

Since there is no `GET /runs` list endpoint:

1. On app load, read `kintsugi_run_ids` from `localStorage` (JSON array of UUIDs).
2. For each stored ID, call `GET /runs/{id}/status` to populate `runStatusCache`.
3. Render `RunList` from `runIds` using cached statuses.
4. "New Run" button calls `POST /runs`, adds the new `run_id` to context state and persists to `localStorage`.
5. The `KillSwitchButton` does not have a specific run ID — it calls `POST /killswitch` and the backend interrupts the currently active workflow. After success, the status poller will reflect `interrupted`.

---

## Error Handling

Each component manages its own `error: string | null` state. Errors are displayed inside the component's bounding box as a `text-red-400 text-sm` message, never as full-page overlays. The global Axios interceptor normalizes all errors to plain `Error` objects with a readable `.message`. Components catch these and set their local error state.

Timeout is set globally at 10 s in the Axios instance. Any request that exceeds this is treated as a network error by the interceptor.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: RunList renders exactly one item per run

*For any* array of run IDs passed to `RunList`, the number of rendered list items equals the length of that array.

**Validates: Requirements 2.1**

---

### Property 2: RunList items contain run ID and status

*For any* run ID and its associated status, the rendered `RunListItem` contains the run ID string and a text representation of the status.

**Validates: Requirements 2.2**

---

### Property 3: LiveConsole log entries are colored by agent type

*For any* `LogEntry` with `agent === 'attacker'`, the rendered element applies a red color class; *for any* entry with `agent === 'defender'`, it applies a blue color class; *for any* entry with `agent === 'system'`, it applies a gray color class.

**Validates: Requirements 3.2**

---

### Property 4: AttackMatrix always renders exactly five technique cells

*For any* run selected and any timeline response, the `AttackMatrix` renders exactly five cells — one per fixed MITRE ATT&CK technique in the catalog (T1078.004, T1087.004, T1526, T1530, T1098.001).

**Validates: Requirements 4.1**

---

### Property 5: AttackMatrix technique cell color matches technique status

*For any* `AttackTechnique` with status `executed`, the rendered cell applies a red color class; *for any* technique with status `detected`, it applies a green color class; *for any* technique with status `not_executed`, it applies a neutral gray color class.

**Validates: Requirements 4.2**

---

### Property 6: AttackMatrix cells display technique identifier

*For any* technique in the fixed catalog, its ID string (e.g. "T1078.004") is present in the text content of its rendered cell.

**Validates: Requirements 4.4**

---

### Property 7: Timeline events are displayed in ascending chronological order

*For any* array of `TimelineEntry` objects (regardless of their original order), the `Timeline` component renders them in ascending order by `timestamp`.

**Validates: Requirements 5.1**

---

### Property 8: Timeline events contain timestamp and description

*For any* `TimelineEntry`, the rendered timeline item contains both the `timestamp` value and the `descripcion` text.

**Validates: Requirements 5.2**

---

### Property 9: Timeline event count is monotonically non-decreasing across polling cycles

*For any* initial set of displayed timeline events, after a subsequent polling cycle that returns a superset of events, the count of displayed events is greater than or equal to the previous count (events are never removed from view).

**Validates: Requirements 5.3**

---

### Property 10: RecommendationCard list renders one card per recommendation

*For any* array of `RecommendationItem` objects, the number of rendered `RecommendationCard` components equals the length of that array.

**Validates: Requirements 6.1**

---

### Property 11: RecommendationCard displays required fields and action buttons

*For any* `RecommendationItem` with `estado === 'pendiente'`, the rendered card contains the `descripcion` text, an Approve button, and a Reject button.

**Validates: Requirements 6.2**

---

### Property 12: RecommendationCard buttons are disabled during submission

*For any* `RecommendationCard` in submitting state (`isSubmitting === true`), both the Approve and Reject buttons have the `disabled` attribute set.

**Validates: Requirements 6.5**

---

### Property 13: KillSwitchButton is rendered for any run status

*For any* value of `RunStatus` (or no run selected), the `KillSwitchButton` is present in the rendered DOM of the left panel.

**Validates: Requirements 7.1**

---

### Property 14: KillSwitchButton is disabled during kill switch submission

*For any* `KillSwitchButton` in submitting state (`isSubmitting === true`), the button element has the `disabled` attribute set.

**Validates: Requirements 7.5**

---

### Property 15: EvidenceVerifier button is disabled during verification

*For any* `EvidenceVerifier` in verification state (`isVerifying === true`), the Verify button has the `disabled` attribute set.

**Validates: Requirements 8.5**

---

### Property 16: ScoreGauge displays both scores when available

*For any* `ScoreGaugeProps` with non-null `scoreBefore` and `scoreAfter` values, both numeric values are present in the rendered output.

**Validates: Requirements 9.1**

---

### Property 17: ScoreGauge shows pending state when scores are null

*For any* `ScoreGaugeProps` with `scoreBefore === null` or `scoreAfter === null`, the rendered output contains a placeholder or "pending" indicator and does not display a numeric score value for the null slot.

**Validates: Requirements 9.3**

---

### Property 18: Network errors are shown in the affected component without collapsing siblings

*For any* component that receives a network error or HTTP 5xx response, that component renders an error message, while sibling panel components (left, center, right panels) remain mounted and visible.

**Validates: Requirements 10.1**

## Chat contextual y CLI web · R12–R13

### Contrato

`POST /runs/{runId}/chat` con el token de operador de la API. El cuerpo solo admite `message` y, opcionalmente, `history`.

```json
{"message":"¿Qué cambió en el puntaje?","history":[{"role":"user","content":"¿Terminó?"},{"role":"assistant","content":"Sí."}]}
```

Respuesta 200 de ejemplo para una ejecución sin puntaje publicado.

```json
{"answer":"Todavía no hay un puntaje disponible para esta ejecución."}
```

Cada pregunta contiene de 1 a 1000 caracteres tras recortar espacios. El historial admite hasta tres pares completos en orden `user`, `assistant`, con hasta 1000 y 2000 caracteres respectivamente. Se rechazan roles adicionales, contenido vacío y campos desconocidos. Errores con el formato de la API existente, 400 por entrada inválida, 401 por token inválido, 404 por ejecución inexistente y 503 por modelo no disponible o respuesta inválida.

### Integración

En el panel central, mantener `LiveConsole` montada y añadir vistas Chat y CLI sin alterar la matriz ni iniciar otro polling. Usar botones accesibles con estado seleccionado, etiquetas para las entradas, Enter para enviar y una región de estado para anunciar resultados.

`App.tsx` usa `selectedRunId` como clave del contenedor de Chat y CLI. Una única instancia de `useChat` conserva turnos completos en memoria, cancela o descarta respuestas al desmontar y bloquea envíos simultáneos. Enviar la pregunta actual una sola vez, separada de los últimos tres pares exitosos. Conservar el borrador tras un error. Renderizar texto escapado por React.

`api/client.ts` añade `askRun` al cliente Axios autenticado, con tiempo de espera específico para chat ajustado al backend. En `api/mock.ts` responder localmente con el mismo contrato y datos de la ejecución simulada. Los tipos viven en `types/api-types.ts`.

### Despacho local de comandos

| Entrada | Resolución |
|---|---|
| `help` | Mostrar este catálogo local |
| `status` | Leer el estado del contexto compartido |
| `timeline` | `getTimeline(runId)` |
| `recommendations` | `getRecommendations(runId)` |
| `score` | `getScore(runId)`, traducir `SCORE_NOT_READY` |
| `ask <pregunta>` | Enviar el texto restante mediante `useChat` |

Interpretar una línea cada vez. Validar el nombre exacto y la aridad antes de consultar datos. El texto tras `ask` es una pregunta opaca. El chat normal acepta lenguaje natural directamente. Mantener el resultado de los GET fuera del historial del modelo. La selección se hace en la lista existente. Quedan fuera del MVP una CLI instalable y la ejecución de archivos.
