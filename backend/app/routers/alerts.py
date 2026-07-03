"""
Alerts router — list and resolve anomaly alerts.

GET   /api/alerts
PATCH /api/alerts/{alert_id}/resolve
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.alert import Alert, AlertSeverity
from app.schemas.alert import AlertListResponse, AlertRead

router = APIRouter()


@router.get(
    "/alerts",
    response_model=AlertListResponse,
    summary="Filtered list of anomaly alerts, newest first",
)
async def list_alerts(
    severity: Optional[str] = Query(
        default=None,
        description="Filter by severity: info | warning | critical",
    ),
    resolved: Optional[bool] = Query(
        default=None,
        description="True → resolved only; False → unresolved only; omit → all",
    ),
    limit: int = Query(default=50, ge=1, le=500, description="Max results to return"),
    db: AsyncSession = Depends(get_db),
) -> AlertListResponse:
    """Return alerts matching the provided filters, ordered by triggered_at descending."""
    query = select(Alert)

    if severity is not None:
        try:
            query = query.where(Alert.severity == AlertSeverity(severity))
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Invalid severity '{severity}'. Use: info | warning | critical",
            )

    if resolved is True:
        query = query.where(Alert.resolved_at.is_not(None))
    elif resolved is False:
        query = query.where(Alert.resolved_at.is_(None))

    query = query.order_by(Alert.triggered_at.desc()).limit(limit)

    result = await db.execute(query)
    alerts = result.scalars().all()

    return AlertListResponse(
        alerts=[AlertRead.model_validate(a) for a in alerts],
        total=len(alerts),
    )


@router.patch(
    "/alerts/{alert_id}/resolve",
    response_model=AlertRead,
    summary="Mark an alert as resolved",
)
async def resolve_alert(
    alert_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> AlertRead:
    """Set resolved_at = now() on the specified alert."""
    result = await db.execute(select(Alert).where(Alert.alert_id == alert_id))
    alert = result.scalar_one_or_none()

    if alert is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Alert {alert_id} not found.",
        )

    if alert.resolved_at is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Alert is already resolved.",
        )

    alert.resolved_at = datetime.now(tz=timezone.utc)
    await db.commit()
    await db.refresh(alert)

    return AlertRead.model_validate(alert)
