"""
Embeddings router — UMAP projection endpoint.

GET /api/embeddings/projection
"""
from __future__ import annotations

import json
import os
import tempfile
from typing import List

from fastapi import APIRouter, Query
from loguru import logger

from app.schemas.metrics import EmbeddingPoint

router = APIRouter()

_UMAP_CACHE_PATH = os.environ.get(
    "UMAP_CACHE_PATH",
    os.path.join(tempfile.gettempdir(), "umap_cache.json")
)


@router.get(
    "/embeddings/projection",
    response_model=List[EmbeddingPoint],
    summary="Precomputed UMAP projection of document embeddings",
)
async def get_embedding_projection(
    dims: int = Query(
        default=2,
        ge=2,
        le=3,
        description="Number of projection dimensions (2 or 3)",
    ),
) -> List[EmbeddingPoint]:
    """Return cached UMAP projection points.

    The cache is populated by the background `projection_job` which runs
    every 30 minutes.  If the cache does not exist yet (no documents ingested,
    or job has not run), an empty list is returned.

    Query param:
        dims — 2 returns x/y only; 3 also returns z when available.
    """
    if not os.path.exists(_UMAP_CACHE_PATH):
        logger.debug(
            "UMAP cache not found at {}. Returning empty projection.", _UMAP_CACHE_PATH
        )
        return []

    try:
        with open(_UMAP_CACHE_PATH, "r", encoding="utf-8") as fh:
            raw: list[dict] = json.load(fh)
    except (json.JSONDecodeError, OSError) as exc:
        logger.warning("Failed to read UMAP cache: {}", exc)
        return []

    points: list[EmbeddingPoint] = []
    for item in raw:
        point = EmbeddingPoint(
            id=str(item.get("id", "")),
            x=float(item.get("x", 0.0)),
            y=float(item.get("y", 0.0)),
            z=float(item["z"]) if dims == 3 and "z" in item else None,
            doc_type=str(item.get("doc_type", "document")),
            content_preview=str(item.get("content_preview", ""))[:200],
            source=str(item.get("source", "")),
            similarity_score=float(item["similarity_score"])
            if "similarity_score" in item
            else None,
        )
        points.append(point)

    logger.debug("Returning {} UMAP projection points.", len(points))
    return points
