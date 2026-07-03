import uuid

from sqlalchemy import Column, Integer, Text, String
from sqlalchemy.dialects.postgresql import UUID
from pgvector.sqlalchemy import Vector

from app.database import Base


class Document(Base):
    __tablename__ = "documents"

    doc_id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    content = Column(Text, nullable=False)
    # 384-dim embedding from all-MiniLM-L6-v2; nullable until ingested
    embedding = Column(Vector(384), nullable=True)
    source = Column(String(500), nullable=False)
    chunk_index = Column(Integer, nullable=False, default=0)
