import uuid
from datetime import datetime

from sqlalchemy import Column, String, Integer, Numeric, DateTime, Enum as SAEnum, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import enum

from app.database import Base


class TraceStatus(str, enum.Enum):
    success = "success"
    error = "error"
    timeout = "timeout"


class Trace(Base):
    __tablename__ = "traces"

    trace_id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    timestamp = Column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
        default=datetime.utcnow,
    )
    user_id = Column(String(255), nullable=False)
    endpoint = Column(String(255), nullable=False)
    model = Column(String(255), nullable=False, index=True)
    status = Column(
        SAEnum(TraceStatus, name="tracestatus"),
        nullable=False,
        default=TraceStatus.success,
        index=True,
    )
    total_latency_ms = Column(Integer, nullable=False)
    prompt_tokens = Column(Integer, nullable=False, default=0)
    completion_tokens = Column(Integer, nullable=False, default=0)
    total_cost_usd = Column(Numeric(12, 8), nullable=False, default=0)
    error_type = Column(String(255), nullable=True)

    # ------------------------------------------------------------------ #
    # Relationships
    # ------------------------------------------------------------------ #
    spans = relationship(
        "Span",
        back_populates="trace",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    retrievals = relationship(
        "Retrieval",
        back_populates="trace",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    evaluations = relationship(
        "Evaluation",
        back_populates="trace",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
