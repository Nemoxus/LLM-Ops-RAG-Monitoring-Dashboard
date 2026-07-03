# MonitorDashboard Follow-Up Log

> Living document — updated after every major implementation step.

---

## Project: LLM Observability & RAG Monitoring Dashboard
**Started:** 2026-06-15  
**Stack:** FastAPI + PostgreSQL/TimescaleDB/pgvector + Next.js 14 + TypeScript + Tailwind + Recharts/Visx/Plotly

---

## ✅ Phase 1 — Foundation (COMPLETE)

### 🏗️ Infrastructure
| File | Status | Notes |
|---|---|---|
| `docker-compose.yml` | ✅ | TimescaleDB-HA (Postgres 16) + pgvector, port 5432 |
| `docker/init.sql` | ✅ | Enables `timescaledb` + `vector` extensions |
| `.env.example` | ✅ | Full template with all variables documented |
| `README.md` | ✅ | Architecture, quick start, tech stack |
| `MonitorDashboardFollowUp.md` | ✅ | This file, in project root |

### 🐍 Backend (FastAPI) — All Files Created
| Module | Files | Status |
|---|---|---|
| Core | `main.py`, `config.py`, `database.py` | ✅ |
| Models | `trace.py`, `span.py`, `retrieval.py`, `document.py`, `evaluation.py`, `alert.py`, `model_pricing.py` | ✅ |
| Schemas | `trace.py`, `metrics.py`, `alert.py` | ✅ |
| Routers | `ingest.py`, `traces.py`, `metrics.py`, `embeddings.py`, `alerts.py`, `quality.py`, `demo.py`, `websocket.py` | ✅ |
| Services | `cost_calculator.py`, `anomaly_detector.py`, `evaluator.py`, `rag_pipeline.py` | ✅ |
| Jobs | `scheduler.py`, `anomaly_job.py`, `projection_job.py` | ✅ |
| Scripts | `generate_synthetic_data.py`, `seed_documents.py` | ✅ |

#### Database Tables Created
| Table | Purpose |
|---|---|
| `traces` | End-to-end request record (latency, tokens, cost, status) |
| `spans` | Per-stage timing with JSONB metadata (embedding→retrieval→rerank→llm→postprocess) |
| `retrievals` | pgvector(384) embeddings + similarity/rerank scores |
| `documents` | Knowledge base chunks with pgvector embeddings (40 seeded chunks) |
| `evaluations` | Faithfulness/relevance/hallucination scores per trace |
| `alerts` | Anomaly alerts with severity + resolution status |
| `model_pricing` | Token cost per model (6 models seeded) |

#### API Endpoints
| Method | Path | Status |
|---|---|---|
| POST | `/api/ingest/trace` | ✅ |
| GET | `/api/traces` | ✅ paginated + filtered |
| GET | `/api/traces/{id}` | ✅ full detail with spans/retrievals/evals |
| GET | `/api/metrics/timeseries` | ✅ 5 metrics × 5 intervals |
| GET | `/api/metrics/cost-breakdown` | ✅ |
| GET | `/api/metrics/kpi-summary` | ✅ p50/p95/p99 via percentile_cont |
| GET | `/api/embeddings/projection` | ✅ UMAP 2D/3D cache |
| GET | `/api/alerts` | ✅ |
| PATCH | `/api/alerts/{id}/resolve` | ✅ |
| GET | `/api/quality/summary` | ✅ |
| GET | `/api/quality/scatter` | ✅ |
| WS | `/ws/live-feed` | ✅ real-time with keepalive |
| POST | `/api/demo/query` | ✅ full RAG pipeline stub |

### ⚛️ Frontend (Next.js 14)
**Status: ✅ Running on `http://localhost:3000`**  
**TypeScript check: ✅ 0 errors**

| Component/File | Status | Notes |
|---|---|---|
| `app/layout.tsx` | ✅ | Dark theme, Inter font, sidebar layout |
| `app/page.tsx` | ✅ | Redirects to /overview |
| `app/globals.css` | ✅ | Dark theme, glassmorphism, glow effects, animations |
| `app/overview/page.tsx` | ✅ | KPI cards + chart + heatmap + live feed |
| `app/latency/page.tsx` | ✅ | Placeholder → Phase 2 |
| `app/cost/page.tsx` | ✅ | Placeholder → Phase 2 |
| `app/quality/page.tsx` | ✅ | Placeholder → Phase 4 |
| `app/errors/page.tsx` | ✅ | Placeholder → Phase 6 |
| `app/traces/page.tsx` | ✅ | Placeholder → Phase 3 |
| `app/compare/page.tsx` | ✅ | Placeholder → Phase 7 |
| `components/layout/Sidebar.tsx` | ✅ | Dark glassmorphism, gradient active state |
| `components/dashboard/KPICard.tsx` | ✅ | Framer Motion, animated count-up, sparkline |
| `components/dashboard/LiveFeed.tsx` | ✅ | WebSocket, AnimatePresence slide-in |
| `components/charts/TimeSeriesChart.tsx` | ✅ | Recharts AreaChart, brushing, dark tooltip |
| `components/charts/ActivityHeatmap.tsx` | ✅ | GitHub-style 90-day heatmap |
| `lib/api.ts` | ✅ | Typed axios client for all endpoints |
| `lib/utils.ts` | ✅ | formatMs/USD/percent/number, color maps |
| `types/index.ts` | ✅ | Full TypeScript types matching backend schemas |
| `hooks/useMetrics.ts` | ✅ | useKPISummary, useTimeSeries hooks |

#### npm packages installed
`recharts`, `framer-motion`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-tooltip`, `@radix-ui/react-slot`, `@radix-ui/react-separator`, `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority`, `cmdk`, `date-fns`, `axios`, `plotly.js`, `react-plotly.js`, `@types/react-plotly.js`, `d3`, `@types/d3`, `react-intersection-observer`, `react-use-websocket`

---

## 🚀 How to Start Everything

### Step 1: Start the database
```bash
docker compose up -d
```

### Step 2: Start the backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

### Step 3: Seed data (first time only)
```bash
cd backend
python scripts/seed_documents.py
python scripts/generate_synthetic_data.py
```
⚠️ Synthetic data generation takes 2-5 minutes (90 days × 24 hours × ~10 requests/hr ≈ 50,000+ traces)

### Step 4: Start the frontend
```bash
cd frontend
npm run dev
```
Dashboard: http://localhost:3000

---

## 📋 Upcoming — Phase 2 (Charts Expansion)

### Latency Page
- Multi-line p50/p95/p99 Recharts LineChart
- Latency distribution histogram (BarChart)
- Trace waterfall / flame graph (custom D3 or Recharts ComposedChart)
- Filter by model selector

## 📋 Completed — Phase 2 (Visualization Suite)
- **[x] Completed**
- Built LatencyHistogram and TraceWaterfall with Gantt-style layout using specific model colors.
- Built CostTreemap, StackedAreaChart, and an interactive CostSimulator to estimate cost reductions when migrating tokens.
- Built ErrorStackedBar and PipelineFunnel with drop-rate percentages.

---

## 📋 Completed — Phase 3 (Trace Explorer & Detail Drawer)
- **[x] Completed**
- Added a `TraceDrawer` component providing in-depth inspection of a specific trace.
- Displays full breakdown, including token consumption visualization, retrieved context, timeline of events (Trace Waterfall), and quality evaluation stats.
- **Recent Fixes**: Resolved Pydantic V2 alias conflicts with SQLAlchemy `metadata` by renaming the ORM column to `span_metadata`. Extended backend timeseries endpoint with `LEFT JOIN` to support `faithfulness` metric aggregations.

---

## 📋 Completed — Phase 4 (Embedding Explorer & RAG Quality)
- **[x] Completed**
- Built RAG Quality scatter plot (Similarity vs Faithfulness).
- Built Hallucination rate charts and Top-k similarity histograms.
- Implemented Embedding space explorer with Plotly 3D scatter and UMAP projection.
- Seeded synthetic data via background script.

---

## 📋 Completed — Phase 5 (Live Demo)
- **[x] Completed**
- Wired up `rag_pipeline.py` with async `httpx` to support multiple live models (Gemini Flash via Google AI Studio, plus free tier models like Gemma 4, Llama 3.3, and Qwen via OpenRouter).
- Built frontend `LiveDemoPanel` with query input and dropdown model selection.
- Fixed WebSocket broadcast parsing on the frontend so new traces seamlessly animate into the Live Request Feed in real-time.
- Handled OpenRouter API rate limits and free-tier rotations dynamically.

---

## 📋 Completed — Phase 6 (Anomaly & Alerts)
- **[x] Completed**
- Wired `anomaly_job.py` to APScheduler to run every 5 minutes and compute z-scores.
- Built the "Errors & Anomalies" dashboard with Pipeline Funnel and recent alerts table.
- Added `<ReferenceArea>` anomaly-shaded bands on `TimeSeriesChart` to visually highlight latency/cost spikes in red.
- Fixed React hydration mismatches on button attributes and deduplicated trace IDs from StrictMode hot-reloads.

---

## 📋 Upcoming — Phase 7 (Polish & Deploy)
- Command palette (Cmd+K) using `cmdk`
- Brushing & linking across charts
- **[x] Export snapshot (html2canvas + jsPDF + CSV)**
- Responsive layout improvements
- Performance audit
- Deploy: Vercel (frontend) + Railway (backend + DB)

---

## 📋 Completed — Phase 7.5 (Settings & Configuration UI)
- **[x] Completed**
- Built a full Settings page with sections for API Keys, Model Configuration, RAG Pipeline parameters, Anomaly Detection thresholds, and Preferences.
- Backed by a new Postgres `app_settings` table (JSONB column).
- Built a live `test-key` endpoint to instantly verify API keys (automatically routes around Google/OpenRouter quota errors).
- Preferences section includes dynamic Color Theme switching, default Date Range, and Default Export Format (PNG/PDF/CSV).
- Built a universal `ExportButton` component that appears on all chart pages and exports DOM snapshots or tabular data based on user preference.

---

## 🔑 API Keys Status
| Key | Status | When Needed |
|---|---|---|
| `GEMINI_API_KEY` | ✅ Added | Live demo generation (Phase 5) |
| `OPENROUTER_API_KEY` | ✅ Added | Live demo generation (Phase 5) |

---

## 🗂️ Environment Variables Reference

### `backend/.env`
```env
DATABASE_URL=postgresql+asyncpg://postgres:postgres@127.0.0.1:5433/llm_monitoring
SYNC_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/llm_monitoring
GEMINI_API_KEY=           # Added
OPENROUTER_API_KEY=       # Added
ENVIRONMENT=development
CORS_ORIGINS=http://localhost:3000
JWT_SECRET=dev_secret_change_in_production
```

### `frontend/.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

---

## 🏛️ Key Architecture Decisions

| Decision | Choice | Reason |
|---|---|---|
| DB | Single Postgres + TimescaleDB + pgvector | Simpler than polyglot, JSONB gives flexibility |
| Embeddings | sentence-transformers local | No API key, no rate limits, free |
| Background jobs | APScheduler | No Redis/Celery complexity in dev |
| Real-time | FastAPI native WebSocket | No extra infra |
| Frontend charts | Recharts + Plotly | Recharts for standard, Plotly for 3D scatter |
| Animations | Framer Motion | Best-in-class React animation library |

---

*Last updated: Phase 7.5 COMPLETE — 2026-07-04*
