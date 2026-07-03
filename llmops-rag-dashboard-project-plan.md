# LLM Observability & RAG Monitoring Dashboard
### A portfolio project plan — full architecture, features, visualizations, and roadmap

---

## 1. Project Overview

This project is a self-hosted analytics dashboard that monitors an AI/RAG application the way a DevOps dashboard monitors a server. It intercepts (or simulates) every step of an LLM request — retrieval, generation, latency, tokens, cost, and quality — logs it, and visualizes it across a rich, interactive frontend.

**Core pitch for interviews:** "I built a system that gives engineering teams visibility into their AI pipeline's cost, latency, and output quality — the same category of tool as Langfuse or Arize Phoenix, but built from scratch to demonstrate full-stack data visualization and systems-design skills."

**Why this works for "dashboard with graphs + AI" roles:**
- Forces you to design a real schema for time-series + unstructured data
- Requires every major chart type (time-series, heatmaps, scatter, treemap, Sankey, gauges, flame graphs)
- The "AI" part is architecturally meaningful (you're monitoring an AI system), not just a chatbot bolted onto a CRUD app
- Demo-safe: works with zero or minimal live API calls

---

## 2. System Architecture

```mermaid
flowchart TB
    subgraph Clients["Demo Clients"]
        A[Synthetic Data Generator]
        B[Live RAG Demo Endpoint]
    end

    subgraph Ingestion["Ingestion Layer (FastAPI)"]
        C[Trace Logger Middleware]
    end

    subgraph Storage["Storage Layer"]
        D[(PostgreSQL + TimescaleDB)]
        E[(pgvector - embeddings)]
    end

    subgraph Processing["Background Workers"]
        F[Anomaly Detection Job]
        G[UMAP/t-SNE Projection Job]
        H[RAG Quality Evaluator]
    end

    subgraph API["API Layer (FastAPI)"]
        I[REST Endpoints]
        J[WebSocket - Live Feed]
    end

    subgraph Frontend["Frontend (Next.js + TS)"]
        K[Dashboard Pages]
        L[Charts: Recharts / Visx / Plotly]
        M[Live Feed Panel]
    end

    A --> C
    B --> C
    C --> D
    C --> E
    D --> F
    D --> G
    D --> H
    F --> D
    G --> D
    H --> D
    D --> I
    E --> I
    I --> K
    C --> J
    J --> M
    K --> L
```

**Data flow in plain terms:**
1. A request comes in (either a real query through the live demo, or a synthetic record from the generator).
2. The middleware logs the full trace: every "span" (embedding → vector search → rerank → LLM call → post-processing), with timing, tokens, and cost for each.
3. Background jobs periodically compute embedding projections (for the embedding explorer), run anomaly detection (z-score on latency/cost), and score RAG quality (faithfulness/relevance).
4. The frontend queries the API for aggregated metrics and renders the visualizations; a WebSocket pushes new traces to a live feed in real time.

---

## 3. Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend framework | Next.js (React) + TypeScript | SSR, fast loads, looks production-grade |
| Styling | Tailwind CSS + shadcn/ui | Polished, modern, minimal custom CSS needed |
| Charting | Recharts (standard charts) + Visx or D3 (custom: flame graph, Sankey) + Plotly.js or Three.js (3D embedding scatter) | Covers the full range of "impressive" chart types |
| Animation | Framer Motion | Smooth transitions, animated counters — high "wow" factor |
| Backend | FastAPI (Python) | Async, auto-generated OpenAPI docs, native to AI ecosystem |
| Primary database | PostgreSQL + TimescaleDB extension | One database for both relational + time-series data; simpler than splitting Mongo/MySQL |
| Vector storage | pgvector (extension on the same Postgres) | Embeddings live next to metadata — no second DB needed |
| Real-time | FastAPI native WebSockets | Live feed of incoming requests |
| Synthetic data | Python: Faker, NumPy, Pandas | Generates realistic historical logs with seasonality + injected incidents |
| Live demo embeddings | sentence-transformers (local, free) or Gemini Embedding API (free tier) | Zero cost, no rate-limit risk |
| Live demo generation | Gemini 2.x Flash (free tier) or OpenRouter free models | Low-volume live demo only |
| Background jobs | APScheduler (simple) or Celery + Redis (if you want to show queue/worker design) | Periodic recompute jobs |
| Containerization | Docker + Docker Compose | One-command local setup |
| Hosting | Vercel (frontend) + Railway/Render/Fly.io (backend + Postgres) | Free/cheap tiers sufficient for a demo |
| Optional bonus layer | Apache Superset connected read-only to the same Postgres | Shows BI-tool fluency without it being your *only* visualization layer |

> **Note on Gemini's original suggestion (MongoDB + MySQL):** that split is a legitimate "polyglot persistence" pattern and you can absolutely keep it if you want to show you can work across both paradigms (Mongo for raw unstructured prompt/response blobs, MySQL for structured metrics). The single-Postgres-with-JSONB approach above is just simpler to build and deploy for a solo portfolio project, while still demonstrating solid schema design (JSONB columns give you the "flexible logging" benefit Mongo would offer).

---

## 4. Data Model

### `traces` (one row per end-to-end request)
| Column | Type | Notes |
|---|---|---|
| trace_id | UUID (PK) | |
| timestamp | timestamptz | Indexed for time-series queries |
| user_id | text | Synthetic user/session identifier |
| endpoint | text | e.g. `/chat`, `/search` |
| model | text | e.g. `gemini-2.0-flash`, `gpt-4o-mini` |
| status | enum | `success`, `error`, `timeout` |
| total_latency_ms | int | |
| prompt_tokens | int | |
| completion_tokens | int | |
| total_cost_usd | numeric | computed from tokens × model pricing |
| error_type | text, nullable | |

### `spans` (one row per pipeline stage within a trace)
| Column | Type | Notes |
|---|---|---|
| span_id | UUID (PK) | |
| trace_id | UUID (FK) | |
| span_type | enum | `embedding`, `retrieval`, `rerank`, `llm_call`, `postprocess` |
| start_offset_ms | int | offset from trace start (powers the waterfall chart) |
| duration_ms | int | |
| metadata | JSONB | flexible per-span details |

### `retrievals` (RAG-specific detail)
| Column | Type | Notes |
|---|---|---|
| retrieval_id | UUID (PK) | |
| trace_id | UUID (FK) | |
| query_embedding | vector(384) | pgvector column |
| retrieved_doc_ids | UUID[] | |
| similarity_scores | float[] | |
| rerank_scores | float[], nullable | |
| top_k | int | |

### `documents` (the knowledge base being retrieved from)
| Column | Type | Notes |
|---|---|---|
| doc_id | UUID (PK) | |
| content | text | |
| embedding | vector(384) | pgvector |
| source | text | |
| chunk_index | int | |

### `evaluations` (quality scoring per trace)
| Column | Type | Notes |
|---|---|---|
| eval_id | UUID (PK) | |
| trace_id | UUID (FK) | |
| faithfulness_score | float (0-1) | how grounded the answer is in retrieved docs |
| relevance_score | float (0-1) | |
| hallucination_flag | boolean | |
| evaluator_model | text | which model/method scored it |

### `model_pricing`
| Column | Type | Notes |
|---|---|---|
| model | text (PK) | |
| input_price_per_1k | numeric | |
| output_price_per_1k | numeric | |

### `alerts`
| Column | Type | Notes |
|---|---|---|
| alert_id | UUID (PK) | |
| alert_type | enum | `latency_spike`, `cost_spike`, `quality_drop`, `error_rate_spike` |
| severity | enum | `info`, `warning`, `critical` |
| triggered_at | timestamptz | |
| resolved_at | timestamptz, nullable | |
| related_trace_ids | UUID[] | |
| description | text | |

---

## 5. Dashboard Pages & Visualizations

### Page 1 — Overview
- **KPI cards** (animated count-up numbers): total requests, avg latency (p50/p95/p99), total spend, error rate, avg faithfulness score — each with a small sparkline showing the 24h trend
- **Requests-per-minute area chart** (time-series, with brushing to zoom into a range)
- **GitHub-style activity heatmap calendar** — daily request volume / error rate over the last ~90 days
- **Live feed strip** — scrolling ticker of the most recent requests (real-time via WebSocket), color-coded by status

### Page 2 — Latency & Performance
- **Multi-line time-series chart**: p50 / p95 / p99 latency over time
- **Trace waterfall / flame graph**: select any single trace and see a Gantt-style breakdown of embedding → retrieval → rerank → LLM call → post-processing, with duration per stage
- **Latency distribution histogram**, filterable by model

### Page 3 — Cost & Token Analytics
- **Cost-over-time area chart**, stacked by model
- **Treemap or sunburst**: cost breakdown by model → endpoint → user segment
- **Token flow Sankey diagram**: input tokens → retrieval context tokens → completion tokens, showing where the budget goes
- **"What-if" cost simulator** (interactive — see Section 6): slider to swap models and see projected monthly cost change

### Page 4 — RAG Retrieval Quality
- **Scatter plot**: retrieval similarity score vs. final faithfulness score, colored by trace status — quickly spot "high similarity but low faithfulness" outliers (a classic RAG failure mode)
- **Histogram**: distribution of top-k similarity scores over time
- **Hallucination rate line chart** with threshold band
- **Embedding space explorer** (2D/3D scatter via UMAP/t-SNE, Plotly or Three.js): documents and queries plotted in embedding space, colored by relevance — clicking a point shows the actual chunk text

### Page 5 — Errors & Anomalies
- **Stacked bar chart**: error types over time
- **Funnel chart**: pipeline stage funnel (received → embedded → retrieved → generated → returned → evaluated) showing drop-off at each stage
- **Anomaly-annotated time-series**: latency/cost charts with auto-detected anomaly regions shaded in red, each with a tooltip explaining what triggered it
- **Alerts table** with severity badges and resolution status

### Page 6 — Trace Explorer
- **Filterable, paginated table** of all traces (filter by model, status, date range, user)
- **Expandable rows** → opens the trace detail drawer with full waterfall, retrieved documents, prompt/response, and evaluation scores

### Page 7 — Prompt / Model Comparison (A/B view)
- **Side-by-side diff viewer** for two prompt versions
- **Grouped bar chart** comparing latency, cost, and quality score across models or prompt versions

---

## 6. "Wow Factor" Interactive Features

These are the features specifically aimed at making the dashboard feel premium and demo-worthy:

1. **Command palette (Cmd/Ctrl+K)** — fuzzy-search across traces, pages, and models, like Linear or Vercel's dashboards
2. **Brushing & linking** — selecting a time range on one chart filters every other chart on the page
3. **Animated KPI counters** — numbers count up on load/refresh (Framer Motion)
4. **Live WebSocket feed** — new synthetic/live requests appear in real time with a subtle slide-in animation
5. **Cost simulator slider** — drag to swap the underlying model and watch the projected monthly cost chart redraw instantly
6. **Embedding explorer with click-to-inspect** — click a dot in the 2D/3D scatter, see the actual document chunk and its similarity score
7. **"Incident replay" button** — pick a historical incident (e.g., "Day 23: embedding model drift") and watch the relevant charts animate through the degradation and recovery
8. **Anomaly auto-highlighting** — red-shaded bands on time-series charts where a z-score threshold was crossed, with hover explanations
9. **Dark mode with a subtle glassmorphism / neon-accent theme** — visually signals "AI/observability tool" aesthetic (think Vercel/Linear/Datadog dark UIs)
10. **Drill-down navigation** — click any data point (a bar, a dot, a cell in the heatmap) to jump straight to the filtered trace explorer
11. **Trace waterfall with hover tooltips** showing exact stage durations and metadata
12. **Export/share** — generate a shareable snapshot/report (PNG or PDF) of the current dashboard view

---

## 7. Backend API Design

| Method & Path | Purpose |
|---|---|
| `POST /api/ingest/trace` | Log a full trace + its spans (used by the live demo and the synthetic generator) |
| `GET /api/traces` | Paginated, filterable list of traces |
| `GET /api/traces/{id}` | Full trace detail including spans, retrievals, evaluation |
| `GET /api/metrics/timeseries?metric=latency&interval=1h` | Aggregated time-series for any metric |
| `GET /api/metrics/cost-breakdown` | Cost grouped by model/endpoint/user |
| `GET /api/embeddings/projection` | Precomputed 2D/3D coordinates for the embedding explorer |
| `GET /api/alerts` | List of detected anomalies/alerts |
| `GET /api/quality/summary` | Aggregated faithfulness/hallucination stats |
| `WS /ws/live-feed` | Streams new traces as they're ingested |
| `POST /api/demo/query` | Runs the live RAG demo pipeline end-to-end and logs the resulting trace |

---

## 8. Synthetic Data Generation Strategy

Build a Python script (`generate_synthetic_data.py`) that produces 90 days of realistic history:

- **Volume pattern**: Poisson-distributed requests per hour, with weekday/weekend seasonality (higher on weekdays) and a daily peak (e.g., business hours)
- **Latency**: log-normal distribution per pipeline stage (embedding ~20-50ms, retrieval ~50-150ms, rerank ~30-80ms, LLM call ~500-3000ms)
- **Tokens & cost**: token counts drawn from realistic ranges per model; cost computed via the `model_pricing` table
- **Quality scores**: faithfulness/relevance drawn from a beta distribution skewed toward "good," with occasional dips
- **Injected incidents** (so anomaly detection has real things to find):
  - A 2-day **latency spike** (e.g., "vector DB migration")
  - A 1-day **cost spike** (e.g., "runaway retry loop" — simulate 5-10x normal token usage for a subset of traces)
  - A 1-week **quality degradation** window (e.g., "embedding model drift" — lower similarity/faithfulness scores)
  - A short **error rate spike** (e.g., "upstream API outage")
- Output: directly insert into Postgres via SQLAlchemy/psycopg, or generate CSVs and bulk-load

---

## 9. Live Demo Mode (the "real" part)

To avoid the dashboard feeling entirely fake during an interview:

1. Build a tiny RAG knowledge base (~30-50 chunks) — e.g., documents about your own projects, or a small fictional product
2. Compute embeddings **locally** with `sentence-transformers` (no API calls, no rate limits)
3. On a user query (via a small "Try it live" input on the dashboard):
   - Embed the query locally
   - Retrieve top-k chunks via pgvector cosine similarity
   - Send the query + retrieved context to **Gemini Flash (free tier)** or an OpenRouter free model for generation
   - Log the full trace (all spans, retrieval scores, cost, latency) exactly like the synthetic data
   - Optionally run a quick faithfulness check (a second small LLM call asking "is this answer grounded in the context?")
4. The new trace appears instantly in the live feed and trace explorer — giving a genuinely interactive moment without risking rate limits (this endpoint will realistically get a handful of calls during a demo, well within any free tier)

---

## 10. Build Roadmap

| Phase | Deliverable |
|---|---|
| 1 | Postgres schema + synthetic data generator + basic FastAPI CRUD + Next.js skeleton with KPI cards and one time-series chart |
| 2 | Full visualization suite: cost charts, token Sankey, error charts, activity heatmap |
| 3 | Trace explorer table + trace detail drawer + waterfall/flame graph |
| 4 | Embedding explorer (UMAP projection job + 2D/3D scatter) + RAG quality scatter plot |
| 5 | WebSocket live feed + live RAG demo endpoint |
| 6 | Anomaly detection job + alerts page + incident replay feature |
| 7 | Polish pass: command palette, dark theme, animations, responsive layout, deploy |

---

## 11. Deployment

- **Local dev**: Docker Compose spinning up Postgres (with TimescaleDB + pgvector extensions), FastAPI backend, and Next.js frontend
- **Production demo**: 
  - Frontend → Vercel (free tier)
  - Backend + Postgres → Railway, Render, or Fly.io (free/hobby tier)
  - Note: free-tier databases may "sleep" after inactivity — consider a lightweight cron ping or mention this in your README so reviewers know to wait a few seconds on first load
- **README essentials**: architecture diagram, setup instructions, screenshots/GIFs of the key interactive features (these matter more than the live link for most reviewers)
