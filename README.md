<div align="center">
  <h1>LLM Ops & RAG Monitoring Dashboard</h1>
  <p><b>The open-source observability platform for production AI applications.</b></p>
  
  [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
  [![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=flat&logo=fastapi)](https://fastapi.tiangolo.com/)
  [![Next.js](https://img.shields.io/badge/Next.js-black?style=flat&logo=next.js)](https://nextjs.org/)
  [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=flat&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
</div>

<br />

Monitor your LLM applications the way DevOps monitors servers. This dashboard tracks every step of your Retrieval-Augmented Generation (RAG) pipeline: retrieval latency, generation quality, token consumption, cost, and hallucination rates in real-time.

Built as an open-source alternative to Langfuse, Arize Phoenix, and Datadog for AI.

---

## 🌟 Key Features

- **End-to-End Tracing:** Waterfall views of every pipeline stage (Embedding → Retrieval → Rerank → LLM).
- **RAG Quality Evaluation:** Track similarity vs. faithfulness to instantly spot hallucinations.
- **Cost & Token Analytics:** Model-level treemaps, cost simulators for migration, and token sankey diagrams.
- **Real-Time Monitoring:** Live WebSocket feed of incoming traces with animated KPI counters.
- **Anomaly Detection:** Background APScheduler jobs calculate z-scores and flag latency/cost spikes automatically.
- **Embedding Space Explorer:** UMAP 2D/3D projections of your document chunks.
- **Live RAG Testing:** Test multiple providers (Gemini, OpenRouter) right from the dashboard.
- **Automated Export:** Download beautiful PNG, PDF, or CSV reports from any chart.

---

## 🚀 FOSS SaaS Model

This project is built using the **Open Core** model:

### 1. Self-Hosted (Free & Open Source)
You can clone this repository and deploy it on your own infrastructure (AWS, GCP, VPS, etc.) absolutely free. You retain 100% control over your data, which is critical for privacy-sensitive AI applications. See the **Quick Start** below.

### 2. Managed Cloud (Coming Soon)
Don't want to manage Postgres, TimescaleDB, and Next.js yourself? We will soon offer a fully managed, multi-tenant cloud version with SAML/SSO, Role-Based Access Control, and SLAs. 

---

## 🛠️ Quick Start (Self-Hosting)

### Prerequisites
- Docker Desktop (for Postgres + pgvector + TimescaleDB)
- Node.js ≥ 18
- Python ≥ 3.11

### 1. Start the Database
Spin up the pre-configured Postgres container with TimescaleDB and pgvector enabled:
```bash
docker compose up -d
```

### 2. Start the Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt

# Seed synthetic data (Generates 90 days of traffic for testing)
python scripts/seed_documents.py
python scripts/generate_synthetic_data.py  

# Start the API
uvicorn app.main:app --reload --port 8000
```
*API docs available at: http://localhost:8000/docs*

### 3. Start the Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
*Dashboard available at: http://localhost:3000*

### 4. Configure API Keys
Once the dashboard is running, navigate to the **Settings** page in the UI to securely add your Gemini or OpenRouter API keys for the Live Demo feature. Keys are stored safely via `dotenv` and hot-reloaded.

---

## 🏛️ Architecture

```mermaid
graph TD
    A[Client Request] --> B(FastAPI Ingest)
    B --> C[(PostgreSQL + TimescaleDB + pgvector)]
    C --> D[Background Jobs]
    D --> E[UMAP Projection]
    D --> F[Anomaly Detection]
    C --> G[REST API & WebSockets]
    G --> H[Next.js Dashboard]
```

---

## 🤝 Contributing

We welcome contributions from the community! Whether it's adding a new chart, optimizing a query, or fixing a bug, your help makes this project better for everyone.

Please read our [Contributing Guidelines](CONTRIBUTING.md) to get started.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE) - see the LICENSE file for details.
