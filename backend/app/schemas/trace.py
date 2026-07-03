"""
Pydantic v2 schemas for Trace, Span, Retrieval, and Evaluation.
"""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


# ============================================================
# Span
# ============================================================

class SpanCreate(BaseModel):
    span_type: str = Field(..., examples=["embedding", "retrieval", "llm_call"])
    start_offset_ms: int = Field(..., ge=0)
    duration_ms: int = Field(..., ge=0)
    span_metadata: Optional[Dict[str, Any]] = Field(default=None)

    model_config = ConfigDict(populate_by_name=True)


class SpanRead(BaseModel):
    span_id: uuid.UUID
    trace_id: uuid.UUID
    span_type: str
    start_offset_ms: int
    duration_ms: int
    span_metadata: Optional[Dict[str, Any]] = Field(default=None)

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


# ============================================================
# Retrieval
# ============================================================

class RetrievalCreate(BaseModel):
    query_embedding: Optional[List[float]] = None
    retrieved_doc_ids: Optional[List[uuid.UUID]] = None
    similarity_scores: Optional[List[float]] = None
    rerank_scores: Optional[List[float]] = None
    top_k: int = Field(default=5, ge=1, le=100)


class RetrievalRead(BaseModel):
    retrieval_id: uuid.UUID
    trace_id: uuid.UUID
    query_embedding: Optional[List[float]] = None
    retrieved_doc_ids: Optional[List[uuid.UUID]] = None
    similarity_scores: Optional[List[float]] = None
    rerank_scores: Optional[List[float]] = None
    top_k: int

    model_config = ConfigDict(from_attributes=True)


# ============================================================
# Evaluation
# ============================================================

class EvaluationCreate(BaseModel):
    faithfulness_score: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    relevance_score: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    hallucination_flag: bool = False
    evaluator_model: str = "heuristic"


class EvaluationRead(BaseModel):
    eval_id: uuid.UUID
    trace_id: uuid.UUID
    faithfulness_score: Optional[float] = None
    relevance_score: Optional[float] = None
    hallucination_flag: bool
    evaluator_model: str

    model_config = ConfigDict(from_attributes=True)


# ============================================================
# Trace
# ============================================================

class TraceCreate(BaseModel):
    """Payload to ingest a completed trace."""
    user_id: str = Field(..., max_length=255)
    endpoint: str = Field(..., max_length=255)
    model: str = Field(..., max_length=255)
    status: str = Field(default="success", pattern="^(success|error|timeout)$")
    total_latency_ms: int = Field(..., ge=0)
    prompt_tokens: int = Field(default=0, ge=0)
    completion_tokens: int = Field(default=0, ge=0)
    total_cost_usd: float = Field(default=0.0, ge=0.0)
    error_type: Optional[str] = Field(default=None, max_length=255)
    timestamp: Optional[datetime] = None

    # Nested children
    spans: List[SpanCreate] = Field(default_factory=list)
    retrieval: Optional[RetrievalCreate] = None
    evaluation: Optional[EvaluationCreate] = None


class TraceRead(BaseModel):
    """Full trace detail including all nested children."""
    trace_id: uuid.UUID
    timestamp: datetime
    user_id: str
    endpoint: str
    model: str
    status: str
    total_latency_ms: int
    prompt_tokens: int
    completion_tokens: int
    total_cost_usd: float
    error_type: Optional[str] = None

    spans: List[SpanRead] = []
    retrievals: List[RetrievalRead] = []
    evaluations: List[EvaluationRead] = []

    model_config = ConfigDict(from_attributes=True)


class TraceListItem(BaseModel):
    """Lightweight representation for paginated table views."""
    trace_id: uuid.UUID
    timestamp: datetime
    user_id: str
    endpoint: str
    model: str
    status: str
    total_latency_ms: int
    prompt_tokens: int
    completion_tokens: int
    total_cost_usd: float
    error_type: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class TraceListResponse(BaseModel):
    traces: List[TraceListItem]
    total: int
    page: int
    page_size: int
