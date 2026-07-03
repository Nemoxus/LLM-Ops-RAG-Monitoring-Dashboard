"""
Ingest router — accepts completed trace payloads and persists them to the DB.

POST /api/ingest/trace
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from loguru import logger
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.evaluation import Evaluation
from app.models.retrieval import Retrieval
from app.models.span import Span
from app.models.trace import Trace, TraceStatus
from app.routers.websocket import broadcast_trace
from app.schemas.trace import TraceCreate

router = APIRouter()


@router.post(
    "/ingest/trace",
    status_code=status.HTTP_201_CREATED,
    summary="Ingest a completed RAG/LLM trace",
)
async def ingest_trace(
    payload: TraceCreate,
    db: AsyncSession = Depends(get_db),
) -> dict[str, Any]:
    """Persist a trace with its spans, retrieval, and evaluation records."""
    try:
        # ---------------------------------------------------------------- #
        # 1. Create Trace
        # ---------------------------------------------------------------- #
        trace = Trace(
            trace_id=uuid.uuid4(),
            timestamp=payload.timestamp or datetime.now(tz=timezone.utc),
            user_id=payload.user_id,
            endpoint=payload.endpoint,
            model=payload.model,
            status=TraceStatus(payload.status),
            total_latency_ms=payload.total_latency_ms,
            prompt_tokens=payload.prompt_tokens,
            completion_tokens=payload.completion_tokens,
            total_cost_usd=payload.total_cost_usd,
            error_type=payload.error_type,
        )
        db.add(trace)
        await db.flush()  # get trace_id before inserting children

        # ---------------------------------------------------------------- #
        # 2. Create Spans
        # ---------------------------------------------------------------- #
        for span_data in payload.spans:
            span = Span(
                span_id=uuid.uuid4(),
                trace_id=trace.trace_id,
                span_type=span_data.span_type,
                start_offset_ms=span_data.start_offset_ms,
                duration_ms=span_data.duration_ms,
                span_metadata=span_data.metadata_ or {},
            )
            db.add(span)

        # ---------------------------------------------------------------- #
        # 3. Create Retrieval (optional)
        # ---------------------------------------------------------------- #
        if payload.retrieval is not None:
            ret = payload.retrieval
            retrieval = Retrieval(
                retrieval_id=uuid.uuid4(),
                trace_id=trace.trace_id,
                query_embedding=ret.query_embedding,
                retrieved_doc_ids=ret.retrieved_doc_ids,
                similarity_scores=ret.similarity_scores,
                rerank_scores=ret.rerank_scores,
                top_k=ret.top_k,
            )
            db.add(retrieval)

        # ---------------------------------------------------------------- #
        # 4. Create Evaluation (optional)
        # ---------------------------------------------------------------- #
        if payload.evaluation is not None:
            ev = payload.evaluation
            evaluation = Evaluation(
                eval_id=uuid.uuid4(),
                trace_id=trace.trace_id,
                faithfulness_score=ev.faithfulness_score,
                relevance_score=ev.relevance_score,
                hallucination_flag=ev.hallucination_flag,
                evaluator_model=ev.evaluator_model,
            )
            db.add(evaluation)

        await db.commit()
        await db.refresh(trace)

        logger.info("Ingested trace {} for user {}", trace.trace_id, trace.user_id)

        # ---------------------------------------------------------------- #
        # 5. Broadcast to WebSocket clients
        # ---------------------------------------------------------------- #
        broadcast_payload = {
            "trace_id": str(trace.trace_id),
            "timestamp": trace.timestamp.isoformat(),
            "model": trace.model,
            "status": trace.status.value,
            "total_latency_ms": trace.total_latency_ms,
            "total_cost_usd": float(trace.total_cost_usd),
            "user_id": trace.user_id,
        }
        await broadcast_trace(broadcast_payload)

        return {"trace_id": str(trace.trace_id), "status": "ingested"}

    except Exception as exc:
        await db.rollback()
        logger.exception("Failed to ingest trace: {}", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ingestion failed: {exc}",
        ) from exc
