"""
Background job: Anomaly detection.

Runs every 5 minutes (configured in scheduler.py).
Detects anomalous latency, cost, and error rate windows and inserts
Alert records into the database when anomalies are found — deduplicating
against alerts created in the last hour.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from loguru import logger
from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.alert import Alert, AlertSeverity, AlertType
from app.services.anomaly_detector import (
    detect_cost_anomalies,
    detect_error_rate_anomalies,
    detect_latency_anomalies,
)


def _severity_from_zscore(zscore: float) -> AlertSeverity:
    """Map |z-score| to a severity level."""
    abs_z = abs(zscore)
    if abs_z >= 4.0:
        return AlertSeverity.critical
    if abs_z >= 3.0:
        return AlertSeverity.warning
    return AlertSeverity.info


async def _alert_exists(
    session,
    alert_type: AlertType,
    window_minutes: int = 60,
) -> bool:
    """Return True if a similar alert was already created within the last *window_minutes*."""
    cutoff = datetime.now(tz=timezone.utc) - timedelta(minutes=window_minutes)
    result = await session.execute(
        select(Alert).where(
            Alert.alert_type == alert_type,
            Alert.triggered_at >= cutoff,
            Alert.resolved_at.is_(None),
        )
    )
    return result.scalar_one_or_none() is not None


async def _process_anomalies(
    session,
    anomalies: list[dict[str, Any]],
    alert_type: AlertType,
    metric_label: str,
) -> int:
    """Insert Alert records for anomalous data points, deduplicating per hour."""
    inserted = 0
    for point in anomalies:
        if not point.get("is_anomaly"):
            continue

        # Deduplication: skip if an unresolved alert of the same type exists
        if await _alert_exists(session, alert_type):
            logger.debug(
                "Skipping duplicate {} alert (already exists within 1h).", alert_type.value
            )
            continue

        severity = _severity_from_zscore(point["zscore"])
        description = (
            f"{metric_label} anomaly detected at {point['timestamp']} — "
            f"value={point['value']:.4f}, z-score={point['zscore']:.2f}"
        )
        alert = Alert(
            alert_id=uuid.uuid4(),
            alert_type=alert_type,
            severity=severity,
            triggered_at=datetime.now(tz=timezone.utc),
            resolved_at=None,
            related_trace_ids=None,
            description=description,
        )
        session.add(alert)
        inserted += 1

    return inserted


async def run_anomaly_detection() -> None:
    """Entry point called by APScheduler every 5 minutes."""
    logger.info("Starting anomaly detection job...")

    async with AsyncSessionLocal() as session:
        try:
            # --- Latency ---------------------------------------------------
            latency_anomalies = await detect_latency_anomalies(session)
            lat_count = await _process_anomalies(
                session,
                latency_anomalies,
                AlertType.latency_spike,
                "Latency (ms)",
            )

            # --- Cost ------------------------------------------------------
            cost_anomalies = await detect_cost_anomalies(session)
            cost_count = await _process_anomalies(
                session,
                cost_anomalies,
                AlertType.cost_spike,
                "Cost (USD)",
            )

            # --- Error rate ------------------------------------------------
            error_anomalies = await detect_error_rate_anomalies(session)
            err_count = await _process_anomalies(
                session,
                error_anomalies,
                AlertType.error_rate_spike,
                "Error rate",
            )

            await session.commit()

            total = lat_count + cost_count + err_count
            logger.info(
                "Anomaly detection complete. Alerts created: latency={}, cost={}, error_rate={}, total={}",
                lat_count,
                cost_count,
                err_count,
                total,
            )

        except Exception as exc:
            await session.rollback()
            logger.exception("Anomaly detection job failed: {}", exc)
