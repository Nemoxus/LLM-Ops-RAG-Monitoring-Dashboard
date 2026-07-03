"""
Quality router — RAG quality analytics endpoints.

GET /api/quality/summary
GET /api/quality/scatter
"""
from __future__ import annotations

from typing import Any, List

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.metrics import QualitySummary

router = APIRouter()


@router.get(
    "/quality/summary",
    response_model=QualitySummary,
    summary="Aggregate RAG quality metrics across all evaluations",
)
async def get_quality_summary(
    db: AsyncSession = Depends(get_db),
) -> QualitySummary:
    """Return average faithfulness, relevance, hallucination rate, and total eval count."""
    sql = text(
        """
        SELECT
            COALESCE(AVG(faithfulness_score), 0)                          AS avg_faithfulness,
            COALESCE(AVG(relevance_score), 0)                             AS avg_relevance,
            COALESCE(
                COUNT(*) FILTER (WHERE hallucination_flag = TRUE)::float
                    / NULLIF(COUNT(*), 0),
                0
            )                                                              AS hallucination_rate,
            COUNT(*)                                                       AS total_evaluations
        FROM evaluations
        """
    )
    result = await db.execute(sql)
    row = result.fetchone()

    return QualitySummary(
        avg_faithfulness=float(row.avg_faithfulness),
        avg_relevance=float(row.avg_relevance),
        hallucination_rate=float(row.hallucination_rate),
        total_evaluations=int(row.total_evaluations),
    )


@router.get(
    "/quality/scatter",
    response_model=List[dict],
    summary="Scatter plot data: similarity score vs faithfulness score per trace",
)
async def get_quality_scatter(
    limit: int = 500,
    db: AsyncSession = Depends(get_db),
) -> List[dict[str, Any]]:
    """Return per-trace scatter data joining traces, retrievals, and evaluations.

    Each point represents one trace and includes:
      - trace_id
      - avg_similarity_score (mean over retrieved docs)
      - faithfulness_score
      - status
    """
    sql = text(
        """
        SELECT
            t.trace_id::text                            AS trace_id,
            -- average of the similarity_scores array stored in retrievals
            COALESCE(
                (
                    SELECT AVG(score)
                    FROM unnest(r.similarity_scores) AS score
                ),
                0.0
            )                                           AS similarity_score,
            e.faithfulness_score,
            t.status::text                              AS status
        FROM traces t
        LEFT JOIN retrievals r  ON r.trace_id = t.trace_id
        LEFT JOIN evaluations e ON e.trace_id = t.trace_id
        WHERE e.faithfulness_score IS NOT NULL
        ORDER BY t.timestamp DESC
        LIMIT :limit
        """
    )
    result = await db.execute(sql, {"limit": limit})
    rows = result.mappings().fetchall()

    return [
        {
            "trace_id": row["trace_id"],
            "similarity_score": float(row["similarity_score"]),
            "faithfulness_score": float(row["faithfulness_score"]),
            "status": row["status"],
        }
        for row in rows
    ]
