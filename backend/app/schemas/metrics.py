"""
Pydantic v2 schemas for metrics endpoints.
"""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict


# ============================================================
# Time-series
# ============================================================

class TimeSeriesPoint(BaseModel):
    timestamp: datetime
    value: float
    label: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class TimeSeriesResponse(BaseModel):
    metric: str
    interval: str
    data: List[TimeSeriesPoint]


# ============================================================
# Cost breakdown
# ============================================================

class CostBreakdownItem(BaseModel):
    model: str
    endpoint: str
    total_cost: float
    request_count: int

    model_config = ConfigDict(from_attributes=True)


class CostBreakdownResponse(BaseModel):
    items: List[CostBreakdownItem]
    total: float


# ============================================================
# KPI summary
# ============================================================

class KPISummary(BaseModel):
    total_requests_24h: int
    avg_latency_p50: float
    avg_latency_p95: float
    avg_latency_p99: float
    total_cost_24h: float
    error_rate_24h: float
    avg_faithfulness: float


# ============================================================
# Quality summary
# ============================================================

class QualitySummary(BaseModel):
    avg_faithfulness: float
    avg_relevance: float
    hallucination_rate: float
    total_evaluations: int


# ============================================================
# Embedding projections
# ============================================================

class EmbeddingPoint(BaseModel):
    id: str
    x: float
    y: float
    z: Optional[float] = None
    doc_type: str
    content_preview: str
    source: Optional[str] = None
    similarity_score: Optional[float] = None

    model_config = ConfigDict(from_attributes=True)


# ============================================================
# Latency percentiles (multi-series, single call)
# ============================================================

class LatencyPercentilePoint(BaseModel):
    timestamp: datetime
    p50: float
    p95: float
    p99: float


class LatencyPercentilesResponse(BaseModel):
    interval: str
    data: List[LatencyPercentilePoint]


# ============================================================
# Error type breakdown per day
# ============================================================

class ErrorBreakdownPoint(BaseModel):
    date: str          # YYYY-MM-DD
    success: int
    error: int
    timeout: int
    total: int


class ErrorBreakdownResponse(BaseModel):
    data: List[ErrorBreakdownPoint]


# ============================================================
# Cost by model per day (for stacked area chart)
# ============================================================

class CostByModelPoint(BaseModel):
    date: str          # YYYY-MM-DD
    costs: dict        # { model_name: cost_usd }


class CostByModelResponse(BaseModel):
    models: List[str]
    data: List[CostByModelPoint]
