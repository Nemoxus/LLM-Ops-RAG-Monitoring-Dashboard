import uuid
from datetime import datetime

from sqlalchemy import Column, String, Text, DateTime, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID, ARRAY
import enum

from app.database import Base


class AlertType(str, enum.Enum):
    latency_spike = "latency_spike"
    cost_spike = "cost_spike"
    quality_drop = "quality_drop"
    error_rate_spike = "error_rate_spike"


class AlertSeverity(str, enum.Enum):
    info = "info"
    warning = "warning"
    critical = "critical"


class Alert(Base):
    __tablename__ = "alerts"

    alert_id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    alert_type = Column(
        SAEnum(AlertType, name="alerttype"),
        nullable=False,
        index=True,
    )
    severity = Column(
        SAEnum(AlertSeverity, name="alertseverity"),
        nullable=False,
        index=True,
    )
    triggered_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow,
        index=True,
    )
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    # Nullable list of trace UUIDs that triggered this alert
    related_trace_ids = Column(ARRAY(UUID(as_uuid=True)), nullable=True)
    description = Column(Text, nullable=False)
