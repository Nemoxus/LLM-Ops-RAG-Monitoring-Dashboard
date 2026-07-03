"""
Metrics router — time-series, cost breakdown, and KPI summary.

GET /api/metrics/timeseries
GET /api/metrics/cost-breakdown
GET /api/metrics/kpi-summary
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.schemas.metrics import (
    CostBreakdownItem,
    CostBreakdownResponse,
    KPISummary,
    TimeSeriesPoint,
    TimeSeriesResponse,
    LatencyPercentilePoint,
    LatencyPercentilesResponse,
    ErrorBreakdownPoint,
    ErrorBreakdownResponse,
    CostByModelPoint,
    CostByModelResponse,
)

router = APIRouter()

# Supported metrics and their SQL expressions
_METRIC_SQL: dict[str, str] = {
    "latency": "AVG(t.total_latency_ms)",
    "cost": "SUM(t.total_cost_usd)",
    "requests": "COUNT(t.trace_id)",
    "error_rate": "COUNT(t.trace_id) FILTER (WHERE t.status = 'error')::float / NULLIF(COUNT(t.trace_id), 0)",
    "faithfulness": "AVG(e.faithfulness_score)",
}

# Valid interval strings → date_trunc granularity
_INTERVAL_TRUNC: dict[str, str] = {
    "15m": "minute",
    "1h": "hour",
    "6h": "hour",
    "1d": "day",
    "7d": "day",
}


@router.get(
    "/metrics/timeseries",
    response_model=TimeSeriesResponse,
    summary="Time-bucketed metric data",
)
async def get_timeseries(
    metric: str = Query(
        default="latency",
        description="Metric name: latency | cost | requests | error_rate | faithfulness",
    ),
    interval: str = Query(
        default="1h",
        description="Bucket interval: 15m | 1h | 6h | 1d | 7d",
    ),
    hours: int = Query(
        default=24,
        ge=1,
        le=8760,
        description="Look-back window in hours",
    ),
    db: AsyncSession = Depends(get_db),
) -> TimeSeriesResponse:
    """Return time-bucketed metric data for chart rendering."""
    if metric not in _METRIC_SQL:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unknown metric '{metric}'. Choose from: {list(_METRIC_SQL.keys())}",
        )
    if interval not in _INTERVAL_TRUNC:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unknown interval '{interval}'. Choose from: {list(_INTERVAL_TRUNC.keys())}",
        )

    trunc = _INTERVAL_TRUNC[interval]
    agg_expr = _METRIC_SQL[metric]
    since = datetime.now(tz=timezone.utc) - timedelta(hours=hours)

    sql = text(
        f"""
        SELECT
            date_trunc(:trunc, t.timestamp) AS bucket,
            {agg_expr}                      AS value
        FROM traces t
        LEFT JOIN evaluations e ON e.trace_id = t.trace_id
        WHERE t.timestamp >= :since
        GROUP BY bucket
        ORDER BY bucket
        """  # noqa: S608
    )
    result = await db.execute(sql, {"trunc": trunc, "since": since})
    rows = result.fetchall()

    points = [
        TimeSeriesPoint(
            timestamp=row.bucket,
            value=float(row.value) if row.value is not None else 0.0,
        )
        for row in rows
    ]
    return TimeSeriesResponse(metric=metric, interval=interval, data=points)


@router.get(
    "/metrics/cost-breakdown",
    response_model=CostBreakdownResponse,
    summary="Cost grouped by model and endpoint",
)
async def get_cost_breakdown(
    hours: int = Query(default=24, ge=1, le=8760),
    db: AsyncSession = Depends(get_db),
) -> CostBreakdownResponse:
    """Return per-model, per-endpoint cost aggregates."""
    since = datetime.now(tz=timezone.utc) - timedelta(hours=hours)

    sql = text(
        """
        SELECT
            model,
            endpoint,
            SUM(total_cost_usd) AS total_cost,
            COUNT(*)            AS request_count
        FROM traces
        WHERE timestamp >= :since
        GROUP BY model, endpoint
        ORDER BY total_cost DESC
        """
    )
    result = await db.execute(sql, {"since": since})
    rows = result.fetchall()

    items = [
        CostBreakdownItem(
            model=row.model,
            endpoint=row.endpoint,
            total_cost=float(row.total_cost or 0),
            request_count=int(row.request_count),
        )
        for row in rows
    ]
    grand_total = sum(i.total_cost for i in items)
    return CostBreakdownResponse(items=items, total=round(grand_total, 8))


@router.get(
    "/metrics/kpi-summary",
    response_model=KPISummary,
    summary="High-level KPI snapshot for the last 24 hours",
)
async def get_kpi_summary(
    db: AsyncSession = Depends(get_db),
) -> KPISummary:
    """Return KPI metrics: request count, p50/p95/p99 latency, cost, error rate, faithfulness."""
    since = datetime.now(tz=timezone.utc) - timedelta(hours=24)

    # Main trace-level stats
    trace_sql = text(
        """
        SELECT
            COUNT(*)                                                AS total_requests,
            COALESCE(
                percentile_cont(0.50) WITHIN GROUP (ORDER BY total_latency_ms), 0
            )                                                       AS p50,
            COALESCE(
                percentile_cont(0.95) WITHIN GROUP (ORDER BY total_latency_ms), 0
            )                                                       AS p95,
            COALESCE(
                percentile_cont(0.99) WITHIN GROUP (ORDER BY total_latency_ms), 0
            )                                                       AS p99,
            COALESCE(SUM(total_cost_usd), 0)                       AS total_cost,
            COALESCE(
                COUNT(*) FILTER (WHERE status = 'error')::float
                    / NULLIF(COUNT(*), 0),
                0
            )                                                       AS error_rate
        FROM traces
        WHERE timestamp >= :since
        """
    )
    trace_result = await db.execute(trace_sql, {"since": since})
    tr = trace_result.fetchone()

    # Average faithfulness from evaluations joined to traces
    eval_sql = text(
        """
        SELECT COALESCE(AVG(e.faithfulness_score), 0) AS avg_faithfulness
        FROM evaluations e
        JOIN traces t ON t.trace_id = e.trace_id
        WHERE t.timestamp >= :since
          AND e.faithfulness_score IS NOT NULL
        """
    )
    eval_result = await db.execute(eval_sql, {"since": since})
    er = eval_result.fetchone()

    return KPISummary(
        total_requests_24h=int(tr.total_requests),
        avg_latency_p50=float(tr.p50),
        avg_latency_p95=float(tr.p95),
        avg_latency_p99=float(tr.p99),
        total_cost_24h=float(tr.total_cost),
        error_rate_24h=float(tr.error_rate),
        avg_faithfulness=float(er.avg_faithfulness),
    )


@router.get(
    "/metrics/latency-percentiles",
    response_model=LatencyPercentilesResponse,
    summary="P50, P95, P99 latency percentiles over time",
)
async def get_latency_percentiles(
    interval: str = Query(default="1h", description="Bucket interval: 15m | 1h | 6h | 1d"),
    hours: int = Query(default=24, ge=1, le=8760),
    db: AsyncSession = Depends(get_db),
) -> LatencyPercentilesResponse:
    if interval not in _INTERVAL_TRUNC:
        raise HTTPException(status_code=422, detail=f"Unknown interval '{interval}'")

    trunc = _INTERVAL_TRUNC[interval]
    since = datetime.now(tz=timezone.utc) - timedelta(hours=hours)

    sql = text(
        """
        SELECT
            date_trunc(:trunc, timestamp) AS bucket,
            COALESCE(percentile_cont(0.50) WITHIN GROUP (ORDER BY total_latency_ms), 0) AS p50,
            COALESCE(percentile_cont(0.95) WITHIN GROUP (ORDER BY total_latency_ms), 0) AS p95,
            COALESCE(percentile_cont(0.99) WITHIN GROUP (ORDER BY total_latency_ms), 0) AS p99
        FROM traces
        WHERE timestamp >= :since
        GROUP BY bucket
        ORDER BY bucket
        """
    )
    result = await db.execute(sql, {"trunc": trunc, "since": since})
    rows = result.fetchall()

    points = [
        LatencyPercentilePoint(
            timestamp=row.bucket,
            p50=float(row.p50),
            p95=float(row.p95),
            p99=float(row.p99),
        )
        for row in rows
    ]
    return LatencyPercentilesResponse(interval=interval, data=points)


@router.get(
    "/metrics/error-breakdown",
    response_model=ErrorBreakdownResponse,
    summary="Daily error counts by status",
)
async def get_error_breakdown(
    days: int = Query(default=30, ge=1, le=90),
    db: AsyncSession = Depends(get_db),
) -> ErrorBreakdownResponse:
    since = datetime.now(tz=timezone.utc) - timedelta(days=days)

    sql = text(
        """
        SELECT
            to_char(date_trunc('day', timestamp), 'YYYY-MM-DD') AS bucket_date,
            COUNT(*) FILTER (WHERE status = 'success') AS success,
            COUNT(*) FILTER (WHERE status = 'error') AS error,
            COUNT(*) FILTER (WHERE status = 'timeout') AS timeout,
            COUNT(*) AS total
        FROM traces
        WHERE timestamp >= :since
        GROUP BY bucket_date
        ORDER BY bucket_date
        """
    )
    result = await db.execute(sql, {"since": since})
    rows = result.fetchall()

    data = [
        ErrorBreakdownPoint(
            date=row.bucket_date,
            success=int(row.success),
            error=int(row.error),
            timeout=int(row.timeout),
            total=int(row.total),
        )
        for row in rows
    ]
    return ErrorBreakdownResponse(data=data)


@router.get(
    "/metrics/cost-by-model",
    response_model=CostByModelResponse,
    summary="Daily cost aggregated by model",
)
async def get_cost_by_model(
    days: int = Query(default=30, ge=1, le=90),
    db: AsyncSession = Depends(get_db),
) -> CostByModelResponse:
    since = datetime.now(tz=timezone.utc) - timedelta(days=days)

    sql = text(
        """
        SELECT
            to_char(date_trunc('day', timestamp), 'YYYY-MM-DD') AS bucket_date,
            model,
            SUM(total_cost_usd) AS cost
        FROM traces
        WHERE timestamp >= :since
        GROUP BY bucket_date, model
        ORDER BY bucket_date, model
        """
    )
    result = await db.execute(sql, {"since": since})
    rows = result.fetchall()

    # Process into dicts per day
    daily_data = {}
    models_seen = set()
    for row in rows:
        d = row.bucket_date
        m = row.model
        c = float(row.cost or 0)
        if d not in daily_data:
            daily_data[d] = {}
        daily_data[d][m] = c
        models_seen.add(m)

    data = [
        CostByModelPoint(date=d, costs=costs)
        for d, costs in sorted(daily_data.items())
    ]
    return CostByModelResponse(models=sorted(list(models_seen)), data=data)

