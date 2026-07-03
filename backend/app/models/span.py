import uuid

from sqlalchemy import Column, Integer, ForeignKey, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
import enum

from app.database import Base


class SpanType(str, enum.Enum):
    embedding = "embedding"
    retrieval = "retrieval"
    rerank = "rerank"
    llm_call = "llm_call"
    postprocess = "postprocess"


class Span(Base):
    __tablename__ = "spans"

    span_id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    trace_id = Column(
        UUID(as_uuid=True),
        ForeignKey("traces.trace_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    span_type = Column(
        SAEnum(SpanType, name="spantype"),
        nullable=False,
    )
    start_offset_ms = Column(Integer, nullable=False)
    duration_ms = Column(Integer, nullable=False)
    # 'metadata' is a reserved SQLAlchemy keyword, so we use span_metadata
    span_metadata = Column("metadata", JSONB, nullable=True, default=dict)

    # ------------------------------------------------------------------ #
    # Relationship
    # ------------------------------------------------------------------ #
    trace = relationship("Trace", back_populates="spans")
