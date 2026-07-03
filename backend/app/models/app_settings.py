"""
ORM model for the app_settings key-value store.

Each row stores one configuration group:
  key         — setting group identifier (e.g. "rag_pipeline", "anomaly")
  value       — JSONB blob for that group
  updated_at  — auto-updated on every upsert
"""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Text
from sqlalchemy.dialects.postgresql import JSONB

from app.database import Base


class AppSettings(Base):
    __tablename__ = "app_settings"

    key = Column(Text, primary_key=True)
    value = Column(JSONB, nullable=False, default=dict)
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(tz=timezone.utc),
        onupdate=lambda: datetime.now(tz=timezone.utc),
    )
