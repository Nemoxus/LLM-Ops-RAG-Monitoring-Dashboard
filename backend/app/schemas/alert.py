"""
Pydantic v2 schemas for Alert endpoints.
"""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict


class AlertRead(BaseModel):
    alert_id: uuid.UUID
    alert_type: str
    severity: str
    triggered_at: datetime
    resolved_at: Optional[datetime] = None
    related_trace_ids: Optional[List[uuid.UUID]] = None
    description: str

    model_config = ConfigDict(from_attributes=True)


class AlertListResponse(BaseModel):
    alerts: List[AlertRead]
    total: int
