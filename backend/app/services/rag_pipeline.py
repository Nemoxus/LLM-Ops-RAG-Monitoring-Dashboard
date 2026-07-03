"""
RAG pipeline service.

Implements embed → retrieve → generate with full observability instrumentation.
Supports multiple LLM providers:
  - Gemini (via Google AI Studio / generativelanguage.googleapis.com)
  - OpenRouter (Llama 3.1, Mistral 7B, Qwen 2.5, etc.)
"""
from __future__ import annotations

import time
import uuid
from typing import Any

import httpx
import numpy as np
from loguru import logger
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.services.cost_calculator import calculate_cost

# ──────────────────────────────────────────────────────────────────────────────
# Model registry — maps display names to provider + API model ID
# ──────────────────────────────────────────────────────────────────────────────
SUPPORTED_MODELS: dict[str, dict[str, str]] = {
    # Gemini via OpenRouter (avoids Google project rate limits)
    "gemini-2.0-flash": {
        "provider": "openrouter",
        "api_model": "google/gemma-4-26b-a4b-it:free",
    },
    # OpenRouter free models
    "llama-3.3-70b": {
        "provider": "openrouter",
        "api_model": "meta-llama/llama-3.3-70b-instruct:free",
    },
    "qwen3-coder": {
        "provider": "openrouter",
        "api_model": "qwen/qwen3-coder:free",
    },
    "gemma-4-31b": {
        "provider": "openrouter",
        "api_model": "google/gemma-4-31b-it:free",
    },
}


class RAGPipeline:
    """Lazy-loading RAG pipeline with embedding, retrieval, and generation."""

    def __init__(self) -> None:
        self._model = None  # loaded on first call to embed()

    # ------------------------------------------------------------------
    # Embedding
    # ------------------------------------------------------------------

    def _load_model(self) -> None:
        """Load the sentence-transformer model (once)."""
        if self._model is None:
            from sentence_transformers import SentenceTransformer  # noqa: PLC0415
            self._model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

    def embed(self, text_input: str) -> list[float]:
        """Return a 384-dimensional embedding for *text_input*.

        Loads the model on first call (lazy initialisation).
        """
        self._load_model()
        embedding: np.ndarray = self._model.encode(text_input, normalize_embeddings=True)
        return embedding.tolist()

    # ------------------------------------------------------------------
    # Retrieval
    # ------------------------------------------------------------------

    async def retrieve(
        self,
        db: AsyncSession,
        query_embedding: list[float],
        top_k: int = 5,
    ) -> list[dict[str, Any]]:
        """Cosine similarity search via pgvector.

        Returns up to *top_k* documents ordered by similarity descending.
        """
        # pgvector's <=> operator is cosine distance; 1 - distance = similarity
        sql = text(
            """
            SELECT
                doc_id::text            AS doc_id,
                content                 AS content,
                source                  AS source,
                chunk_index             AS chunk_index,
                1 - (embedding <=> CAST(:embedding AS vector)) AS similarity
            FROM documents
            WHERE embedding IS NOT NULL
            ORDER BY embedding <=> CAST(:embedding AS vector)
            LIMIT :top_k
            """
        )
        vec_str = "[" + ",".join(str(v) for v in query_embedding) + "]"
        result = await db.execute(sql, {"embedding": vec_str, "top_k": top_k})
        rows = result.mappings().fetchall()
        return [dict(row) for row in rows]

    # ------------------------------------------------------------------
    # Generation — live multi-provider LLM calls
    # ------------------------------------------------------------------

    async def _call_gemini(
        self, prompt: str, model_id: str
    ) -> tuple[str, int, int]:
        """Call Google AI Studio (Gemini) API.

        Returns (response_text, prompt_tokens, completion_tokens).
        """
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_id}:generateContent?key={settings.gemini_api_key}"
        )
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.7,
                "maxOutputTokens": 512,
            },
        }

        async with httpx.AsyncClient(timeout=60.0) as http:
            resp = await http.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()

        # Extract response text
        response_text = (
            data.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "")
        )

        # Extract token usage
        usage = data.get("usageMetadata", {})
        prompt_tokens = usage.get("promptTokenCount", 0)
        completion_tokens = usage.get("candidatesTokenCount", 0)

        return response_text, prompt_tokens, completion_tokens

    async def _call_openrouter(
        self, prompt: str, model_id: str
    ) -> tuple[str, int, int]:
        """Call OpenRouter API (OpenAI-compatible).

        Returns (response_text, prompt_tokens, completion_tokens).
        """
        url = "https://openrouter.ai/api/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {settings.openrouter_api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "LLM Monitor Dashboard",
        }
        payload = {
            "model": model_id,
            "messages": [
                {"role": "user", "content": prompt},
            ],
            "max_tokens": 512,
            "temperature": 0.7,
        }

        async with httpx.AsyncClient(timeout=60.0) as http:
            import asyncio
            max_retries = 3
            for attempt in range(max_retries):
                resp = await http.post(url, json=payload, headers=headers)
                if resp.status_code == 429 and attempt < max_retries - 1:
                    wait = 2 ** (attempt + 1)  # 2s, 4s
                    logger.warning("OpenRouter 429 rate limit — retrying in {}s (attempt {}/{})", wait, attempt + 1, max_retries)
                    await asyncio.sleep(wait)
                    continue
                resp.raise_for_status()
                break
            data = resp.json()

        # Extract response text
        response_text = (
            data.get("choices", [{}])[0]
            .get("message", {})
            .get("content", "")
        )

        # Extract token usage
        usage = data.get("usage", {})
        prompt_tokens = usage.get("prompt_tokens", 0)
        completion_tokens = usage.get("completion_tokens", 0)

        return response_text, prompt_tokens, completion_tokens

    async def generate(
        self,
        query: str,
        context_chunks: list[str],
        model: str = "gemini-2.0-flash",
    ) -> tuple[str, int, int]:
        """Generate a response from retrieved context using a live LLM.

        Routes to Gemini or OpenRouter based on the model registry.

        Returns:
            (response_text, prompt_tokens, completion_tokens)
        """
        context_text = "\n\n".join(context_chunks)
        prompt = (
            f"You are a knowledgeable AI assistant. Answer the following question "
            f"using ONLY the provided context. If the context doesn't contain "
            f"enough information, say so.\n\n"
            f"Context:\n{context_text}\n\n"
            f"Question: {query}\n\n"
            f"Answer:"
        )

        model_info = SUPPORTED_MODELS.get(model)

        if model_info is None:
            # Fallback: try treating model name as a Gemini model
            logger.warning("Unknown model '{}', falling back to Gemini.", model)
            model_info = {"provider": "gemini", "api_model": model}

        provider = model_info["provider"]
        api_model = model_info["api_model"]

        try:
            if provider == "gemini":
                return await self._call_gemini(prompt, api_model)
            else:
                return await self._call_openrouter(prompt, api_model)
        except httpx.HTTPStatusError as exc:
            logger.error(
                "LLM API error ({}): {} — {}",
                provider, exc.response.status_code, exc.response.text[:300],
            )
            raise
        except Exception as exc:
            logger.error("LLM call failed ({}): {}", provider, exc)
            raise

    # ------------------------------------------------------------------
    # Full pipeline
    # ------------------------------------------------------------------

    async def run(
        self,
        db: AsyncSession,
        query: str,
        user_id: str = "demo",
        model: str = "gemini-2.0-flash",
        endpoint: str = "/api/demo/query",
    ) -> dict[str, Any]:
        """Execute the full RAG pipeline and return a trace-compatible dict.

        Steps:
          1. Embed the query (timed as the embedding span).
          2. Retrieve top-k documents from pgvector (timed as retrieval span).
          3. Generate a response (timed as the llm_call span).
          4. Assemble spans, retrieval metadata, and timing.
        """
        pipeline_start = time.perf_counter()

        # --- Span 1: embedding -------------------------------------------
        t0 = time.perf_counter()
        query_embedding = self.embed(query)
        embed_duration_ms = int((time.perf_counter() - t0) * 1000)

        # --- Span 2: retrieval --------------------------------------------
        t1 = time.perf_counter()
        docs = await self.retrieve(db, query_embedding, top_k=5)
        retrieval_duration_ms = int((time.perf_counter() - t1) * 1000)

        context_chunks = [d["content"] for d in docs]
        retrieved_doc_ids = [uuid.UUID(d["doc_id"]) for d in docs]
        similarity_scores = [float(d["similarity"]) for d in docs]

        # --- Span 3: generation -------------------------------------------
        t2 = time.perf_counter()
        response, prompt_tokens, completion_tokens = await self.generate(
            query, context_chunks, model=model
        )
        llm_duration_ms = int((time.perf_counter() - t2) * 1000)

        # --- Total latency ------------------------------------------------
        total_latency_ms = int((time.perf_counter() - pipeline_start) * 1000)
        total_cost = calculate_cost(model, prompt_tokens, completion_tokens)

        # --- Assemble result dict -----------------------------------------
        embed_start = 0
        retrieval_start = embed_duration_ms
        llm_start = retrieval_start + retrieval_duration_ms

        model_info = SUPPORTED_MODELS.get(model, {})

        return {
            # Trace-level fields
            "user_id": user_id,
            "endpoint": endpoint,
            "model": model,
            "status": "success",
            "total_latency_ms": total_latency_ms,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_cost_usd": total_cost,
            "error_type": None,
            # Spans
            "spans": [
                {
                    "span_type": "embedding",
                    "start_offset_ms": embed_start,
                    "duration_ms": embed_duration_ms,
                    "metadata": {"model": "all-MiniLM-L6-v2"},
                },
                {
                    "span_type": "retrieval",
                    "start_offset_ms": retrieval_start,
                    "duration_ms": retrieval_duration_ms,
                    "metadata": {"top_k": 5, "doc_count": len(docs)},
                },
                {
                    "span_type": "llm_call",
                    "start_offset_ms": llm_start,
                    "duration_ms": llm_duration_ms,
                    "metadata": {
                        "model": model,
                        "provider": model_info.get("provider", "unknown"),
                        "api_model": model_info.get("api_model", model),
                    },
                },
            ],
            # Retrieval metadata
            "retrieval": {
                "query_embedding": query_embedding,
                "retrieved_doc_ids": retrieved_doc_ids,
                "similarity_scores": similarity_scores,
                "rerank_scores": None,
                "top_k": 5,
            },
            # Response + context for evaluation
            "response": response,
            "context_chunks": context_chunks,
        }


# Module-level singleton
rag_pipeline = RAGPipeline()
