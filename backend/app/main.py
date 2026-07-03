"""
FastAPI application entry point.
"""
from __future__ import annotations

from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from app.config import settings
from app.database import create_tables
from app.jobs.scheduler import shutdown_scheduler, start_scheduler
from app.routers import alerts, demo, embeddings, ingest, metrics, quality, traces
from app.routers import websocket
from app.routers import settings as settings_router


# ---------------------------------------------------------------------------
# Lifespan
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Application startup and shutdown logic."""
    logger.info("Starting LLM Monitor API (environment={})", settings.environment)

    # Create DB tables (idempotent — uses CREATE TABLE IF NOT EXISTS semantics)
    await create_tables()
    logger.info("Database tables ensured.")

    # Start background scheduler
    start_scheduler()

    yield  # ← application serves requests here

    # Graceful shutdown
    shutdown_scheduler()
    logger.info("LLM Monitor API shut down cleanly.")


# ---------------------------------------------------------------------------
# Application factory
# ---------------------------------------------------------------------------

app = FastAPI(
    title="LLM RAG Monitoring Dashboard API",
    description=(
        "Observe and analyse your AI/RAG pipeline in real time: "
        "cost tracking, latency percentiles, quality scoring, "
        "anomaly detection, and live WebSocket feed."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

# ---------------------------------------------------------------------------
# Middleware
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------

app.include_router(ingest.router,           prefix="/api", tags=["Ingestion"])
app.include_router(traces.router,           prefix="/api", tags=["Traces"])
app.include_router(metrics.router,          prefix="/api", tags=["Metrics"])
app.include_router(embeddings.router,       prefix="/api", tags=["Embeddings"])
app.include_router(alerts.router,           prefix="/api", tags=["Alerts"])
app.include_router(quality.router,          prefix="/api", tags=["Quality"])
app.include_router(demo.router,             prefix="/api", tags=["Demo"])
app.include_router(settings_router.router,  prefix="/api", tags=["Settings"])
app.include_router(websocket.router,                       tags=["WebSocket"])


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@app.get("/health", tags=["Health"])
async def health_check() -> dict:
    """Simple liveness probe used by load balancers and Docker health checks."""
    return {"status": "ok", "version": "1.0.0", "environment": settings.environment}
