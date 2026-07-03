import uuid

from sqlalchemy import Column, Integer, ForeignKey, ARRAY, Float
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector

from app.database import Base


class Retrieval(Base):
    __tablename__ = "retrievals"

    retrieval_id = Column(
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
    # 384-dim embedding from all-MiniLM-L6-v2
    query_embedding = Column(Vector(384), nullable=True)
    retrieved_doc_ids = Column(ARRAY(UUID(as_uuid=True)), nullable=True)
    similarity_scores = Column(ARRAY(Float), nullable=True)
    rerank_scores = Column(ARRAY(Float), nullable=True)
    top_k = Column(Integer, nullable=False, default=5)

    # ------------------------------------------------------------------ #
    # Relationship
    # ------------------------------------------------------------------ #
    trace = relationship("Trace", back_populates="retrievals")
