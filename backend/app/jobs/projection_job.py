"""
Background job: UMAP projection of document embeddings.

Runs every 30 minutes (configured in scheduler.py).
Queries all document embeddings from the database, projects them to 2D
using UMAP, and writes the result to a JSON cache file that the embeddings
router serves directly.
"""
from __future__ import annotations

import json
import os
import tempfile
from typing import Any

from loguru import logger
from sqlalchemy import text

from app.database import AsyncSessionLocal

_UMAP_CACHE_PATH = os.environ.get(
    "UMAP_CACHE_PATH",
    os.path.join(tempfile.gettempdir(), "umap_cache.json")
)
_MIN_DOCUMENTS = 5


async def run_projection_job() -> None:
    """Entry point called by APScheduler every 30 minutes."""
    logger.info("Starting UMAP projection job...")

    # ------------------------------------------------------------------ #
    # 1. Fetch document embeddings from the database
    # ------------------------------------------------------------------ #
    async with AsyncSessionLocal() as session:
        try:
            result = await session.execute(
                text(
                    """
                    SELECT
                        doc_id::text    AS doc_id,
                        content         AS content,
                        source          AS source,
                        embedding       AS embedding
                    FROM documents
                    WHERE embedding IS NOT NULL
                    ORDER BY doc_id
                    """
                )
            )
            rows = result.mappings().fetchall()
        except Exception as exc:
            logger.exception("Failed to query document embeddings: {}", exc)
            return

    if len(rows) < _MIN_DOCUMENTS:
        logger.info(
            "Only {} document(s) found — need at least {} to run UMAP. Skipping.",
            len(rows),
            _MIN_DOCUMENTS,
        )
        return

    # ------------------------------------------------------------------ #
    # 2. Parse embeddings
    # ------------------------------------------------------------------ #
    import numpy as np  # noqa: PLC0415 — deferred to avoid startup overhead

    doc_ids: list[str] = []
    contents: list[str] = []
    sources: list[str] = []
    embeddings_list: list[list[float]] = []

    for row in rows:
        raw_embedding = row["embedding"]
        # pgvector returns embeddings as a string like "[0.1, 0.2, ...]"
        # or as a list depending on the driver.
        if isinstance(raw_embedding, str):
            raw_embedding = json.loads(raw_embedding)
        if raw_embedding is None:
            continue
        doc_ids.append(str(row["doc_id"]))
        contents.append(str(row["content"]))
        sources.append(str(row["source"]))
        embeddings_list.append(list(raw_embedding))

    if len(embeddings_list) < _MIN_DOCUMENTS:
        logger.info("Fewer than {} valid embeddings. Skipping UMAP.", _MIN_DOCUMENTS)
        return

    embeddings_array = np.array(embeddings_list, dtype=np.float32)

    # ------------------------------------------------------------------ #
    # 3. Run UMAP
    # ------------------------------------------------------------------ #
    try:
        import umap  # noqa: PLC0415

        reducer = umap.UMAP(
            n_components=2,
            n_neighbors=min(15, len(embeddings_list) - 1),
            min_dist=0.1,
            metric="cosine",
            random_state=42,
        )
        projection: np.ndarray = reducer.fit_transform(embeddings_array)
    except Exception as exc:
        logger.exception("UMAP projection failed: {}", exc)
        return

    # ------------------------------------------------------------------ #
    # 4. Build and write JSON cache
    # ------------------------------------------------------------------ #
    cache: list[dict[str, Any]] = []
    for i, doc_id in enumerate(doc_ids):
        cache.append(
            {
                "id": doc_id,
                "x": float(projection[i, 0]),
                "y": float(projection[i, 1]),
                "doc_type": "document",
                "content_preview": contents[i][:200],
                "source": sources[i],
            }
        )

    try:
        tmp_path = _UMAP_CACHE_PATH + ".tmp"
        with open(tmp_path, "w", encoding="utf-8") as fh:
            json.dump(cache, fh)
        os.replace(tmp_path, _UMAP_CACHE_PATH)
        logger.info(
            "UMAP projection complete. {} points written to {}.",
            len(cache),
            _UMAP_CACHE_PATH,
        )
    except OSError as exc:
        logger.exception("Failed to write UMAP cache: {}", exc)

if __name__ == "__main__":
    import asyncio
    asyncio.run(run_projection_job())
