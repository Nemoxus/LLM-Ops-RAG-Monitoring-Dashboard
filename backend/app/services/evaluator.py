"""
Heuristic RAG quality evaluator.

Provides lightweight, dependency-free faithfulness and relevance scoring
based on token overlap.  These heuristics run in-process without any LLM
calls and serve as the default evaluator until a model-based evaluator is
wired in (Phase 5).
"""
from __future__ import annotations

import re
from typing import Any


# ---------------------------------------------------------------------------
# Text helpers
# ---------------------------------------------------------------------------

def _tokenize(text: str) -> set[str]:
    """Lowercase-tokenize a string into a bag of words."""
    return set(re.findall(r"\b[a-z0-9]+\b", text.lower()))


# ---------------------------------------------------------------------------
# Core scoring functions
# ---------------------------------------------------------------------------

def heuristic_faithfulness(response: str, context_chunks: list[str]) -> float:
    """Estimate how grounded the response is in the provided context.

    Algorithm:
      - Extract unigrams from the response (answer tokens).
      - Build a vocabulary of all tokens present in any context chunk.
      - Score = fraction of response tokens that appear in the context vocab.
      - Falls back to 0.0 if the response is empty.

    Returns:
        Float in [0.0, 1.0].
    """
    if not response.strip():
        return 0.0

    response_tokens = _tokenize(response)
    if not response_tokens:
        return 0.0

    context_vocab: set[str] = set()
    for chunk in context_chunks:
        context_vocab |= _tokenize(chunk)

    if not context_vocab:
        return 0.0

    overlap = response_tokens & context_vocab
    return round(len(overlap) / len(response_tokens), 4)


def heuristic_relevance(query: str, response: str) -> float:
    """Estimate how relevant the response is to the query.

    Algorithm:
      - Extract unigrams from the query.
      - Score = fraction of query tokens that appear in the response.
      - Falls back to 0.0 if the query is empty.

    Returns:
        Float in [0.0, 1.0].
    """
    if not query.strip() or not response.strip():
        return 0.0

    query_tokens = _tokenize(query)
    if not query_tokens:
        return 0.0

    response_tokens = _tokenize(response)
    overlap = query_tokens & response_tokens
    return round(len(overlap) / len(query_tokens), 4)


def is_hallucination(faithfulness_score: float, threshold: float = 0.3) -> bool:
    """Return True if the faithfulness score is below the hallucination threshold.

    A low faithfulness score means the response contains many tokens that are
    not grounded in the retrieved context — a proxy signal for hallucination.
    """
    return faithfulness_score < threshold


# ---------------------------------------------------------------------------
# High-level async evaluator
# ---------------------------------------------------------------------------

async def evaluate_trace(
    query: str,
    response: str,
    context_chunks: list[str],
) -> dict[str, Any]:
    """Compute all quality metrics for a single RAG trace.

    Returns a dict compatible with EvaluationCreate schema.
    """
    faithfulness = heuristic_faithfulness(response, context_chunks)
    relevance = heuristic_relevance(query, response)
    hallucination = is_hallucination(faithfulness)

    return {
        "faithfulness_score": faithfulness,
        "relevance_score": relevance,
        "hallucination_flag": hallucination,
        "evaluator_model": "heuristic",
    }
