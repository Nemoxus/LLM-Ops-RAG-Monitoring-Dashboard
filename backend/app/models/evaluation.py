import uuid

from sqlalchemy import Column, Float, Boolean, String, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.database import Base


class Evaluation(Base):
    __tablename__ = "evaluations"

    eval_id = Column(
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
    # RAG quality metrics — all in [0.0, 1.0] range
    faithfulness_score = Column(Float, nullable=True)   # how faithful to context
    relevance_score = Column(Float, nullable=True)       # how relevant to query
    hallucination_flag = Column(Boolean, nullable=False, default=False)
    evaluator_model = Column(String(255), nullable=False, default="heuristic")

    # ------------------------------------------------------------------ #
    # Relationship
    # ------------------------------------------------------------------ #
    trace = relationship("Trace", back_populates="evaluations")
