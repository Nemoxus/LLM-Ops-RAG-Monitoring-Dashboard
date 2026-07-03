"""
Traces router — paginated list and detail views.

GET /api/traces          — paginated, filterable list
GET /api/traces/{id}     — full trace with nested spans/retrievals/evaluations
"""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.trace import Trace, TraceStatus
from app.schemas.trace import TraceListItem, TraceListResponse, TraceRead

router = APIRouter()


@router.get(
    "/traces",
    response_model=TraceListResponse,
    summary="Paginated trace list with optional filters",
)
async def list_traces(
    page: int = Query(default=1, ge=1, description="Page number (1-indexed)"),
    page_size: int = Query(default=50, ge=1, le=500, description="Items per page"),
    model: Optional[str] = Query(default=None, description="Filter by model name"),
    status_filter: Optional[str] = Query(
        default=None, alias="status", description="Filter by status: success | error | timeout"
    ),
    date_from: Optional[datetime] = Query(default=None, description="ISO datetime lower bound"),
    date_to: Optional[datetime] = Query(default=None, description="ISO datetime upper bound"),
    db: AsyncSession = Depends(get_db),
) -> TraceListResponse:
    """Return a paginated list of traces matching the supplied filters."""
    query = select(Trace)

    # Apply filters
    if model:
        query = query.where(Trace.model == model)
    if status_filter:
        try:
            query = query.where(Trace.status == TraceStatus(status_filter))
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Invalid status value: '{status_filter}'. Use success | error | timeout.",
            )
    if date_from:
        query = query.where(Trace.timestamp >= date_from)
    if date_to:
        query = query.where(Trace.timestamp <= date_to)

    # Total count
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total: int = total_result.scalar_one()

    # Paginated results — newest first
    offset = (page - 1) * page_size
    query = query.order_by(Trace.timestamp.desc()).offset(offset).limit(page_size)
    result = await db.execute(query)
    traces = result.scalars().all()

    return TraceListResponse(
        traces=[TraceListItem.model_validate(t) for t in traces],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/traces/{trace_id}",
    response_model=TraceRead,
    summary="Full trace detail with spans, retrievals, and evaluations",
)
async def get_trace(
    trace_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> TraceRead:
    """Return a single trace with all nested children eagerly loaded."""
    result = await db.execute(
        select(Trace)
        .where(Trace.trace_id == trace_id)
        .options(
            selectinload(Trace.spans),
            selectinload(Trace.retrievals),
            selectinload(Trace.evaluations),
        )
    )
    trace = result.scalar_one_or_none()

    if trace is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trace {trace_id} not found.",
        )

    return TraceRead.model_validate(trace)
