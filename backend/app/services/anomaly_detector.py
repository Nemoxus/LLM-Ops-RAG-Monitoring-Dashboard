"""
Z-score–based anomaly detector for latency, cost, and error rate.

All queries operate over the last 24 hours and bucket data by hour using
PostgreSQL's date_trunc function.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

import numpy as np
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


# ---------------------------------------------------------------------------
# Core z-score helper
# ---------------------------------------------------------------------------

def compute_zscore(values: list[float]) -> list[float]:
    """Return z-scores for a list of floats.

    Uses population standard deviation.  If std == 0 (all identical), every
    z-score is 0.0 to avoid division-by-zero.
    """
    if not values:
        return []
    arr = np.array(values, dtype=float)
    mean = arr.mean()
    std = arr.std()
    if std == 0:
        return [0.0] * len(values)
    return ((arr - mean) / std).tolist()


# ---------------------------------------------------------------------------
# Internal helper
# ---------------------------------------------------------------------------

def _build_result(
    timestamps: list[datetime],
    values: list[float],
    threshold: float = 2.5,
) -> list[dict[str, Any]]:
    zscores = compute_zscore(values)
    return [
        {
            "timestamp": ts,
            "value": val,
            "zscore": round(z, 4),
            "is_anomaly": abs(z) > threshold,
        }
        for ts, val, z in zip(timestamps, values, zscores)
    ]


# ---------------------------------------------------------------------------
# Public async detector functions
# ---------------------------------------------------------------------------

async def detect_latency_anomalies(
    db: AsyncSession,
    threshold: float = 2.5,
) -> list[dict[str, Any]]:
    """Detect hours where average latency is anomalously high/low.

    Returns one record per hour bucket over the last 24 h.
    """
    since = datetime.now(tz=timezone.utc) - timedelta(hours=24)
    sql = text(
        """
        SELECT
            date_trunc('hour', timestamp) AS bucket,
            AVG(total_latency_ms)         AS avg_latency
        FROM traces
        WHERE timestamp >= :since
        GROUP BY bucket
        ORDER BY bucket
        """
    )
    result = await db.execute(sql, {"since": since})
    rows = result.fetchall()
    if not rows:
        return []
    timestamps = [r.bucket for r in rows]
    values = [float(r.avg_latency) for r in rows]
    return _build_result(timestamps, values, threshold)


async def detect_cost_anomalies(
    db: AsyncSession,
    threshold: float = 2.5,
) -> list[dict[str, Any]]:
    """Detect hours where total cost is anomalously high."""
    since = datetime.now(tz=timezone.utc) - timedelta(hours=24)
    sql = text(
        """
        SELECT
            date_trunc('hour', timestamp) AS bucket,
            SUM(total_cost_usd)           AS total_cost
        FROM traces
        WHERE timestamp >= :since
        GROUP BY bucket
        ORDER BY bucket
        """
    )
    result = await db.execute(sql, {"since": since})
    rows = result.fetchall()
    if not rows:
        return []
    timestamps = [r.bucket for r in rows]
    values = [float(r.total_cost) for r in rows]
    return _build_result(timestamps, values, threshold)


async def detect_error_rate_anomalies(
    db: AsyncSession,
    threshold: float = 2.5,
) -> list[dict[str, Any]]:
    """Detect hours where the error rate (errors / total) is anomalously high."""
    since = datetime.now(tz=timezone.utc) - timedelta(hours=24)
    sql = text(
        """
        SELECT
            date_trunc('hour', timestamp)                         AS bucket,
            COUNT(*) FILTER (WHERE status = 'error')::float
                / NULLIF(COUNT(*), 0)                             AS error_rate
        FROM traces
        WHERE timestamp >= :since
        GROUP BY bucket
        ORDER BY bucket
        """
    )
    result = await db.execute(sql, {"since": since})
    rows = result.fetchall()
    if not rows:
        return []
    timestamps = [r.bucket for r in rows]
    values = [float(r.error_rate or 0.0) for r in rows]
    return _build_result(timestamps, values, threshold)
