"""
Demo router — live RAG pipeline demo endpoint.

POST /api/demo/query
"""
from __future__ import annotations

import time
import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from loguru import logger
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.evaluation import Evaluation
from app.models.retrieval import Retrieval
from app.models.span import Span, SpanType
from app.models.trace import Trace, TraceStatus
from app.routers.websocket import broadcast_trace
from app.services.evaluator import evaluate_trace
from app.services.rag_pipeline import rag_pipeline

router = APIRouter()


class DemoQueryRequest(BaseModel):
    query: str
    user_id: str = "demo"
    model: str = "gemini-2.0-flash"


class DemoQueryResponse(BaseModel):
    response: str
    trace_id: str
    latency_ms: int
    tokens_used: int
    faithfulness_score: float
    relevance_score: float
    hallucination_flag: bool


@router.post(
    "/demo/query",
    response_model=DemoQueryResponse,
    summary="Run a live RAG query and ingest the resulting trace",
)
async def demo_query(
    payload: DemoQueryRequest,
    db: AsyncSession = Depends(get_db),
) -> DemoQueryResponse:
    """Execute a full RAG pipeline run, persist the trace, and return the response.

    The pipeline:
      1. Embeds the query with all-MiniLM-L6-v2.
      2. Retrieves similar documents from pgvector.
      3. Generates a response (stub until Phase 5 Gemini integration).
      4. Evaluates faithfulness and relevance heuristically.
      5. Persists the complete trace record to the database.
      6. Broadcasts the trace event via WebSocket.
    """
    wall_start = time.perf_counter()

    try:
        # ---------------------------------------------------------------- #
        # 1. Run RAG pipeline
        # ---------------------------------------------------------------- #
        trace_data = await rag_pipeline.run(
            db=db,
            query=payload.query,
            user_id=payload.user_id,
            model=payload.model,
            endpoint="/api/demo/query",
        )

        # ---------------------------------------------------------------- #
        # 2. Evaluate quality
        # ---------------------------------------------------------------- #
        eval_result = await evaluate_trace(
            query=payload.query,
            response=trace_data["response"],
            context_chunks=trace_data.get("context_chunks", []),
        )

        # ---------------------------------------------------------------- #
        # 3. Persist trace
        # ---------------------------------------------------------------- #
        trace_id = uuid.uuid4()
        now = datetime.now(tz=timezone.utc)

        trace = Trace(
            trace_id=trace_id,
            timestamp=now,
            user_id=trace_data["user_id"],
            endpoint=trace_data["endpoint"],
            model=trace_data["model"],
            status=TraceStatus.success,
            total_latency_ms=trace_data["total_latency_ms"],
            prompt_tokens=trace_data["prompt_tokens"],
            completion_tokens=trace_data["completion_tokens"],
            total_cost_usd=trace_data["total_cost_usd"],
            error_type=None,
        )
        db.add(trace)
        await db.flush()

        # Spans
        for sp in trace_data.get("spans", []):
            span = Span(
                span_id=uuid.uuid4(),
                trace_id=trace_id,
                span_type=SpanType(sp["span_type"]),
                start_offset_ms=sp["start_offset_ms"],
                duration_ms=sp["duration_ms"],
                span_metadata=sp.get("metadata", {}),
            )
            db.add(span)

        # Retrieval
        ret_data = trace_data.get("retrieval")
        if ret_data:
            retrieval = Retrieval(
                retrieval_id=uuid.uuid4(),
                trace_id=trace_id,
                query_embedding=ret_data.get("query_embedding"),
                retrieved_doc_ids=ret_data.get("retrieved_doc_ids"),
                similarity_scores=ret_data.get("similarity_scores"),
                rerank_scores=ret_data.get("rerank_scores"),
                top_k=ret_data.get("top_k", 5),
            )
            db.add(retrieval)

        # Evaluation
        evaluation = Evaluation(
            eval_id=uuid.uuid4(),
            trace_id=trace_id,
            faithfulness_score=eval_result["faithfulness_score"],
            relevance_score=eval_result["relevance_score"],
            hallucination_flag=eval_result["hallucination_flag"],
            evaluator_model=eval_result["evaluator_model"],
        )
        db.add(evaluation)

        await db.commit()

        logger.info("Demo query trace {} persisted successfully.", trace_id)

        # ---------------------------------------------------------------- #
        # 4. Broadcast via WebSocket
        # ---------------------------------------------------------------- #
        await broadcast_trace(
            {
                "trace_id": str(trace_id),
                "timestamp": now.isoformat(),
                "model": trace_data["model"],
                "status": "success",
                "total_latency_ms": trace_data["total_latency_ms"],
                "total_cost_usd": float(trace_data["total_cost_usd"]),
                "user_id": trace_data["user_id"],
                "faithfulness_score": eval_result["faithfulness_score"],
            }
        )

        total_tokens = trace_data["prompt_tokens"] + trace_data["completion_tokens"]

        return DemoQueryResponse(
            response=trace_data["response"],
            trace_id=str(trace_id),
            latency_ms=trace_data["total_latency_ms"],
            tokens_used=total_tokens,
            faithfulness_score=eval_result["faithfulness_score"],
            relevance_score=eval_result["relevance_score"],
            hallucination_flag=eval_result["hallucination_flag"],
        )

    except Exception as exc:
        await db.rollback()
        logger.exception("Demo query failed: {}", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Demo query failed: {exc}",
        ) from exc
