# Goal Extension: Settings & Configuration UI
## LLM Observability Dashboard — Phase 7.5

> Paste this entire file as a prompt to your AI coding assistant (Cursor, Claude, Copilot, etc.).
> It is self-contained — all context needed is included below.

---

## What We're Building

A **Settings page** (`/settings`) inside the existing Next.js 14 dashboard that lets a user interactively configure:

- API keys (Gemini, OpenRouter) — with masked input, reveal toggle, and live connection test
- Active model roster — which models are available in the Live Demo panel and their priority order
- RAG pipeline parameters — top-k, similarity threshold, rerank toggle, evaluator model
- Anomaly detection thresholds — z-score sensitivity per metric
- General preferences — theme toggle (light/dark), anomaly job interval

All config values are **persisted to the backend** via a new `/api/settings` endpoint family, which writes to a new `app_settings` Postgres table. The `.env` file is the fallback/default source; UI values override env values at runtime. Keys entered in the UI are **never returned in plaintext** after saving — only a masked hint is shown.

---

## Project Context (already built)

**Stack:** FastAPI + PostgreSQL/TimescaleDB + Next.js 14 + TypeScript + Tailwind CSS + Framer Motion + Radix UI + Lucide React

**Existing packages available (no new installs needed):**
`recharts`, `framer-motion`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-tooltip`, `@radix-ui/react-slot`, `@radix-ui/react-separator`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`, `cmdk`, `date-fns`, `axios`

**Existing backend `.env` variables (already set):**
```
GEMINI_API_KEY=<user's key>
OPENROUTER_API_KEY=<user's key>
DATABASE_URL=postgresql+asyncpg://postgres:postgres@127.0.0.1:5433/llm_monitoring
SYNC_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/llm_monitoring
ENVIRONMENT=development
CORS_ORIGINS=http://localhost:3000
JWT_SECRET=dev_secret_change_in_production
```

**Existing frontend env:**
```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

---

## Design Language — Apply Exactly

This must match the **Notion-inspired design system** already established in the project.

### Color Tokens (CSS custom properties already in `globals.css`)
```css
/* Light mode  — [data-theme="light"] */
--bg-primary: #FFFFFF;
--bg-secondary: #F7F6F3;
--bg-tertiary: #F1F1EF;
--border-default: #E9E9E7;
--border-subtle: rgba(55, 53, 47, 0.09);
--text-primary: #37352F;
--text-secondary: #787774;
--text-tertiary: #9B9A97;
--accent-blue: #2383E2;
--accent-blue-soft: #E7F3FC;

/* Dark mode — [data-theme="dark"] */
--bg-primary: #191919;
--bg-secondary: #202020;
--bg-tertiary: #2F2F2F;
--border-default: rgba(255, 255, 255, 0.094);
--border-subtle: rgba(255, 255, 255, 0.055);
--text-primary: #D4D4D4;
--text-secondary: #9B9B9B;
--text-tertiary: #6F6F6F;
--accent-blue: #4B9FE6;
--accent-blue-soft: rgba(75, 159, 230, 0.13);
```

### Typography
- Font: `Inter` (already loaded)
- Page title: 20px, weight 600, `--text-primary`
- Section heading: 13px, weight 500, uppercase, letter-spacing 0.06em, `--text-secondary`
- Body / label: 14px, weight 400, `--text-primary`
- Caption / hint: 12px, weight 400, `--text-tertiary`

### Component Rules
- All containers: `background: var(--bg-primary)`, `border: 1px solid var(--border-default)`, `border-radius: 8px`, `padding: 20px 24px`
- No drop shadows on containers at rest (shadows only on floating dropdowns/modals)
- Inputs: `background: var(--bg-tertiary)`, no border, `border-radius: 6px`, `padding: 8px 12px`, 14px text
- Buttons — Primary: `background: var(--accent-blue)`, white text, `border-radius: 6px`, `padding: 7px 14px`, 13px weight 500
- Buttons — Secondary: transparent background, `border: 1px solid var(--border-default)`, `color: var(--text-primary)`
- Section dividers: `border-top: 1px solid var(--border-subtle)`, no margin decorations
- Status badges: pill shape (`border-radius: 999px`), 11px text, weight 500 — green `#4CAF6E` bg tint for "connected", red `#E03E3E` bg tint for "error", gray for "not set"
- All color transitions: `transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease`

---

## Page Layout — `/settings`

The page uses the **same sidebar layout** as the rest of the app. Add "Settings" as the last item in `Sidebar.tsx` with a `Settings` icon from `lucide-react`.

The settings page itself is a **two-column layout** on desktop (≥1024px), **single column** on mobile:
- Left column (~220px, fixed): vertical section navigation (anchor links within the page) — sticky on scroll
- Right column (flex-grow): the actual settings sections stacked vertically with 24px gap

**Left nav items** (anchor links, no page reload):
1. API Keys
2. Model Configuration
3. RAG Pipeline
4. Anomaly Detection
5. Preferences

Each nav item: 14px, `--text-secondary` default, `--text-primary` + left `2px solid var(--accent-blue)` border when the section is in view (use `IntersectionObserver`). Active item gets `--bg-secondary` background, `border-radius: 6px`.

---

## Section 1 — API Keys

**UI elements:**

One card per provider. Each card contains:
- Provider name + icon (use a simple colored circle with provider initial as the icon, e.g. "G" for Gemini in blue, "O" for OpenRouter in purple)
- Status badge: "Connected", "Not Set", or "Error" depending on the last test result
- Label: "API Key" — 12px caption
- Input: `type="password"` by default, with an **Eye / EyeOff** toggle button (Lucide icon) on the right side inside the input to reveal/mask the key. Input shows a masked hint (`sk-...abc4` — last 4 chars + asterisks) when a key is already saved; fully editable when the user clicks into it.
- Two buttons below the input: **Save** (primary) and **Test Connection** (secondary)
- "Test Connection" calls the backend's `/api/settings/test-key` endpoint, shows an inline spinner (Framer Motion), then replaces itself with a temporary "✓ Connected" or "✗ Failed" result that fades out after 3 seconds
- A small 12px caption below: e.g. "Used for Gemini 2.0 Flash in the Live Demo panel. Keys are stored encrypted server-side and never returned in plaintext."

**Cards to include:**
1. **Google Gemini** — key name `GEMINI_API_KEY`, provider hint "Google AI Studio — gemini-2.0-flash"
2. **OpenRouter** — key name `OPENROUTER_API_KEY`, provider hint "Supports Llama 3.3, Qwen, Gemma 4 (free tier)"

---

## Section 2 — Model Configuration

**Purpose:** Control which models appear in the Live Demo dropdown and their display order.

**UI:**

A **drag-to-reorder list** of model rows. Each row contains:
- A drag handle icon (`GripVertical` from Lucide) on the left — `--text-tertiary` color, `cursor: grab`
- Model name (14px, `--text-primary`) + provider tag (pill badge, e.g. "Gemini", "OpenRouter")
- Model string shown as a small monospace caption below the name (e.g. `gemini-2.0-flash-exp`)
- A toggle switch (Notion-style pill toggle, 36×20px) on the right to enable/disable this model in the demo panel
- A subtle `--border-subtle` bottom border between rows (no border on last row)

**Pre-populated model list (from existing `rag_pipeline.py`):**
| Display Name | Model String | Provider | Default On |
|---|---|---|---|
| Gemini 2.0 Flash | `gemini-2.0-flash-exp` | Gemini | ✅ |
| Gemma 4 | `google/gemma-3-27b-it:free` | OpenRouter | ✅ |
| Llama 3.3 70B | `meta-llama/llama-3.3-70b-instruct:free` | OpenRouter | ✅ |
| Qwen 3 235B | `qwen/qwen3-235b-a22b:free` | OpenRouter | ✅ |
| Mistral 7B | `mistralai/mistral-7b-instruct:free` | OpenRouter | ❌ |

For drag-to-reorder: use the existing `@radix-ui` primitives if possible, or implement a simple mouse/touch drag with `framer-motion`'s `drag` + `Reorder` components (`framer-motion` exports `Reorder.Group` and `Reorder.Item` which handle this natively — use these).

A **"Save Order & Visibility"** primary button at the bottom of this section saves the current state.

---

## Section 3 — RAG Pipeline

**Purpose:** Tune the retrieval parameters used in `rag_pipeline.py` at runtime (no restart needed).

**Controls:**

1. **Top-K Documents** — label + number input (min 1, max 20, step 1, default 5) + caption "Number of document chunks retrieved per query"
2. **Similarity Threshold** — label + a **range slider** (min 0.0, max 1.0, step 0.01, default 0.65) with the current value shown as a live-updating number badge to the right of the slider. Caption: "Minimum cosine similarity score to include a chunk in context"
3. **Enable Reranking** — label + Notion-style toggle. Caption: "Applies a cross-encoder reranker after initial retrieval. Increases latency by ~80ms on average."
4. **Evaluator Model** — label + a styled `<select>` (or Radix `DropdownMenu`) listing: "Gemini 2.0 Flash (default)", "GPT-4o Mini", "Self-evaluate (no external call)". Caption: "Model used to score faithfulness and relevance after each response."
5. **Max Response Tokens** — number input (min 128, max 4096, step 64, default 1024) + caption

A **"Save Pipeline Config"** primary button. A small note below: "Changes take effect immediately — no server restart required."

---

## Section 4 — Anomaly Detection

**Purpose:** Configure the z-score thresholds that `anomaly_job.py` uses.

**Controls:**

Intro caption (12px, `--text-secondary`): "The anomaly detector runs every 5 minutes. It flags data points that exceed these z-score thresholds relative to the recent rolling window."

A **table-style layout** (not a real `<table>` — use CSS grid, 3 columns):
- Column headers: "Metric", "Z-Score Threshold", "Severity"
- Rows for: Latency (p95), Total Cost, Error Rate, Hallucination Rate, Token Count

Each row:
- **Metric name** — 14px, `--text-primary`
- **Z-Score Threshold** — number input (min 1.0, max 5.0, step 0.1, default values: 2.5 / 2.0 / 3.0 / 2.5 / 2.5) styled like a compact input, width ~80px
- **Severity** — a segmented control / tab-style selector with 3 options: "Info" / "Warning" / "Critical" — styled as 3 small pills, the selected one fills with the corresponding color (blue / yellow / red at low opacity with matching text color)

Below the table:
- **Anomaly Job Interval** — label + a select dropdown: "1 minute", "5 minutes (default)", "15 minutes", "30 minutes"
- **Rolling Window** — label + select: "1 hour", "6 hours", "24 hours (default)", "7 days"

A **"Save Detection Config"** primary button.

---

## Section 5 — Preferences

**Purpose:** UI preferences and general app config.

**Controls:**

1. **Theme** — label "Color Theme" + the same pill toggle switch from the top bar (Sun/Moon icon, synced with the global theme state). Caption: "Switches between light and dark mode across the dashboard."
2. **Default Date Range** — label + select: "Last 24 hours", "Last 7 days (default)", "Last 30 days", "Last 90 days". Caption: "Default time window applied when you open any chart page."
3. **Live Feed** — label "Live Request Feed" + toggle. Caption: "Show the real-time WebSocket feed on the Overview page. Disable to reduce browser CPU usage."
4. **Compact Mode** — label + toggle. Caption: "Reduces row height and padding throughout the dashboard."
5. **Export Format** — label + segmented control: "PNG" / "PDF" / "CSV". Caption: "Default format used by the Export button on chart pages."

A **"Save Preferences"** secondary-style button (since these are lower-stakes).

---

## Backend Implementation

### New file: `backend/app/routers/settings.py`

Implement the following endpoints:

```
GET  /api/settings                  → returns all current config (keys masked)
PUT  /api/settings                  → saves any subset of config values
POST /api/settings/test-key         → { provider: "gemini" | "openrouter" } → { success: bool, latency_ms: int, error?: str }
GET  /api/settings/models           → returns the ordered, enabled model list
PUT  /api/settings/models           → saves model order + enabled flags
```

### New database table: `app_settings`

```sql
CREATE TABLE IF NOT EXISTS app_settings (
    key   TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now()
);
```

This is a simple key-value store. Keys map to setting groups:

| Key | Value shape |
|---|---|
| `api_keys` | `{ gemini_masked: "...abc4", openrouter_masked: "...xy91" }` — **never store plaintext keys here** — actual keys live only in `.env` and are updated there by the backend on save |
| `models` | `[{ id, name, model_string, provider, enabled, order }]` |
| `rag_pipeline` | `{ top_k, similarity_threshold, reranking_enabled, evaluator_model, max_tokens }` |
| `anomaly` | `{ thresholds: {...}, job_interval_minutes, rolling_window_hours }` |
| `preferences` | `{ default_date_range, live_feed_enabled, compact_mode, export_format }` |

**On save of API keys:** the backend should write the new key value directly into the running process's environment (`os.environ["GEMINI_API_KEY"] = new_key`) so `rag_pipeline.py` picks it up immediately without a restart. Additionally, write/update the `.env` file on disk using Python's `dotenv` library (`python-dotenv`) so the key persists across restarts. Return only the masked version in the response.

**Test-key endpoint logic:**
- For Gemini: make a minimal `POST` to `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent` with a 1-token prompt and measure response time
- For OpenRouter: make a minimal `POST` to `https://openrouter.ai/api/v1/chat/completions` with the cheapest free model and measure response time
- Return `{ success: true/false, latency_ms: N, error: "..." }`

Register the new router in `main.py`:
```python
from app.routers import settings as settings_router
app.include_router(settings_router.router, prefix="/api/settings", tags=["settings"])
```

---

## Frontend Implementation

### New files to create:

```
frontend/
  app/
    settings/
      page.tsx                        ← main page, two-column layout
  components/
    settings/
      SettingsSectionNav.tsx          ← left sticky nav with IntersectionObserver
      ApiKeyCard.tsx                  ← single provider key card
      ModelReorderList.tsx            ← drag-to-reorder model list (framer-motion Reorder)
      RagPipelineForm.tsx             ← sliders, toggles, selects
      AnomalyThresholdTable.tsx       ← grid table with segmented severity controls
      PreferencesForm.tsx             ← theme toggle + other prefs
      NotionToggle.tsx                ← reusable 36×20px pill toggle component
      NotionSegmented.tsx             ← reusable segmented control (2–3 options)
  hooks/
    useSettings.ts                    ← GET + PUT /api/settings, useModels hook
  types/
    settings.ts                       ← TypeScript types for all settings shapes
```

### Sidebar update (`components/layout/Sidebar.tsx`)

Add a new nav item at the bottom of the sidebar list, **separated from the main nav items by a `<Separator />`** from `@radix-ui/react-separator`:
```tsx
{ href: "/settings", icon: Settings, label: "Settings" }
```

### `NotionToggle.tsx` — reusable toggle

```tsx
// Props: checked: boolean, onChange: (v: boolean) => void, label?: string
// Visual: 36×20px pill track, 16px circle thumb, slides left/right with 180ms ease
// Track color: var(--bg-tertiary) when off, var(--accent-blue) at 70% opacity when on
// Thumb: var(--bg-primary) circle with a 1px var(--border-default) border
// Use framer-motion spring for thumb position
```

### `NotionSegmented.tsx` — reusable segmented control

```tsx
// Props: options: { value: string, label: string, color?: string }[], value: string, onChange
// Visual: inline row of pill buttons, 1px var(--border-default) border around the group
// Selected: fills with the option's color (or --accent-blue-soft) + text matches accent
// Unselected: transparent bg, --text-secondary text
// border-radius: 6px for the group, 4px for individual segments
```

### State management

Use React `useState` + `useEffect` — no external state library needed. Each section manages its own local draft state. The "Save" button fires the PUT request and shows an inline **toast-style confirmation** ("Saved ✓") that fades out after 2 seconds. Use Framer Motion `AnimatePresence` for the toast animation. No page-level form — each section saves independently.

---

## Interaction Details

**API Key input behavior:**
1. On load: show masked hint (`••••••••••••abc4`) in a disabled-looking input
2. On click/focus: clear the field, switch to `type="text"` briefly, then `type="password"` — user types new key
3. Eye icon toggles between masked/unmasked view
4. "Save" button: disabled until the field value has changed from the masked hint
5. After save: re-mask and show "Saved ✓" inline

**Test Connection button behavior:**
1. Click → button text replaced with a small `Loader2` icon (Lucide) spinning with `animate-spin`
2. On result → button text becomes "✓ Connected" (green text) or "✗ Failed" (red text) with the latency shown: "✓ Connected · 341ms"
3. After 3 seconds → smoothly fades back to "Test Connection" text (Framer Motion opacity transition)
4. The status badge at the top of the card also updates to reflect the new status

**Slider (similarity threshold):**
- Styled `<input type="range">` — override default browser styling with CSS: accent-color `var(--accent-blue)`, track height 4px rounded, thumb 14px circle
- Live-updating value badge (pill, `--bg-tertiary` background) floats to the right of the slider, updates on every `onChange` event (no debounce needed — purely visual)

**Drag-to-reorder (model list):**
- Use `framer-motion`'s `Reorder.Group` + `Reorder.Item` — these handle all drag logic
- The `GripVertical` icon should only be fully visible (`opacity: 1`) on row hover; otherwise `opacity: 0.3`
- A `layoutId` per item enables smooth positional animation when order changes

---

## File-by-File Implementation Order

Build in this order to avoid import errors:

1. `types/settings.ts` — define all TypeScript interfaces first
2. `backend/app/routers/settings.py` — backend endpoints + `app_settings` table migration
3. Register router in `backend/app/main.py`
4. `hooks/useSettings.ts` — data fetching hooks
5. `components/settings/NotionToggle.tsx`
6. `components/settings/NotionSegmented.tsx`
7. `components/settings/ApiKeyCard.tsx`
8. `components/settings/ModelReorderList.tsx`
9. `components/settings/RagPipelineForm.tsx`
10. `components/settings/AnomalyThresholdTable.tsx`
11. `components/settings/PreferencesForm.tsx`
12. `components/settings/SettingsSectionNav.tsx`
13. `app/settings/page.tsx` — compose all sections
14. Update `components/layout/Sidebar.tsx` — add Settings nav item

---

## TypeScript Interfaces (for `types/settings.ts`)

```typescript
export interface ApiKeyStatus {
  provider: "gemini" | "openrouter";
  masked_hint: string | null;      // e.g. "••••abc4" or null if not set
  status: "connected" | "error" | "not_set";
  last_tested_at: string | null;
}

export interface ModelConfig {
  id: string;
  name: string;
  model_string: string;
  provider: "gemini" | "openrouter";
  enabled: boolean;
  order: number;
}

export interface RagPipelineConfig {
  top_k: number;
  similarity_threshold: number;
  reranking_enabled: boolean;
  evaluator_model: string;
  max_tokens: number;
}

export interface AnomalyThreshold {
  metric: string;
  z_score_threshold: number;
  severity: "info" | "warning" | "critical";
}

export interface AnomalyConfig {
  thresholds: AnomalyThreshold[];
  job_interval_minutes: number;
  rolling_window_hours: number;
}

export interface AppPreferences {
  default_date_range: "24h" | "7d" | "30d" | "90d";
  live_feed_enabled: boolean;
  compact_mode: boolean;
  export_format: "png" | "pdf" | "csv";
}

export interface AllSettings {
  api_keys: ApiKeyStatus[];
  models: ModelConfig[];
  rag_pipeline: RagPipelineConfig;
  anomaly: AnomalyConfig;
  preferences: AppPreferences;
}
```

---

## What NOT to Do

- Do not add any new npm packages — everything needed is already installed
- Do not use a global form submit — each section has its own save button
- Do not return plaintext API keys from the backend under any circumstances
- Do not use `localStorage` for settings persistence — all state lives in Postgres via the API
- Do not add heavy decorations (gradients on containers, box shadows on cards at rest, colored section backgrounds) — keep it Notion-quiet
- Do not use `<form>` HTML elements — use `onClick` handlers on buttons as per the project's existing convention

---

## Definition of Done

- [ ] `/settings` page renders with correct two-column layout matching Notion design language
- [ ] Left section nav highlights the active section on scroll
- [ ] API Key cards show masked hints on load, support save + test connection with animated feedback
- [ ] Model list is drag-reorderable and toggleable, saves to backend
- [ ] RAG Pipeline sliders/toggles/selects save to backend and are reflected in `rag_pipeline.py` immediately (no restart)
- [ ] Anomaly threshold table saves new z-score values and severity levels
- [ ] Preferences section theme toggle is synced with the global `data-theme` attribute
- [ ] All sections show inline "Saved ✓" toast on successful save
- [ ] Settings nav item appears in the sidebar below a separator
- [ ] 0 TypeScript errors (`npx tsc --noEmit`)
- [ ] Both light and dark mode render correctly for all components
