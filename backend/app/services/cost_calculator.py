"""
Cost calculator service.

Provides per-model pricing lookup and cost computation from token counts.
Prices are in USD per 1 000 tokens.
"""
from __future__ import annotations

# ---------------------------------------------------------------------------
# Model pricing table (USD / 1 000 tokens)
# ---------------------------------------------------------------------------
MODEL_PRICING: dict[str, dict[str, float]] = {
    "gemini-2.0-flash": {
        "input_per_1k": 0.000075,   # $0.075 / 1M input tokens
        "output_per_1k": 0.000300,  # $0.300 / 1M output tokens
    },
    "gemini-1.5-pro": {
        "input_per_1k": 0.001250,   # $1.25  / 1M input tokens
        "output_per_1k": 0.005000,  # $5.00  / 1M output tokens
    },
    "gpt-4o-mini": {
        "input_per_1k": 0.000150,   # $0.150 / 1M input tokens
        "output_per_1k": 0.000600,  # $0.600 / 1M output tokens
    },
    "gpt-4o": {
        "input_per_1k": 0.002500,   # $2.50  / 1M input tokens
        "output_per_1k": 0.010000,  # $10.00 / 1M output tokens
    },
    "claude-3-haiku": {
        "input_per_1k": 0.000250,   # $0.250 / 1M input tokens
        "output_per_1k": 0.001250,  # $1.25  / 1M output tokens
    },
    "mistral-7b-free": {
        "input_per_1k": 0.0,        # free tier
        "output_per_1k": 0.0,
    },
    "llama-3.3-70b": {
        "input_per_1k": 0.0,        # free tier (OpenRouter)
        "output_per_1k": 0.0,
    },
    "qwen3-coder": {
        "input_per_1k": 0.0,        # free tier (OpenRouter)
        "output_per_1k": 0.0,
    },
    "gemma-4-31b": {
        "input_per_1k": 0.0,        # free tier (OpenRouter)
        "output_per_1k": 0.0,
    },
}

# Default fallback pricing used when the model is not in the table
_DEFAULT_PRICING = {
    "input_per_1k": 0.001000,
    "output_per_1k": 0.002000,
}


def calculate_cost(model: str, prompt_tokens: int, completion_tokens: int) -> float:
    """Return total USD cost for a single LLM call.

    Args:
        model: Model identifier string (e.g. "gpt-4o-mini").
        prompt_tokens: Number of input/prompt tokens consumed.
        completion_tokens: Number of output/completion tokens generated.

    Returns:
        Total cost in USD as a float rounded to 8 decimal places.
    """
    pricing = MODEL_PRICING.get(model, _DEFAULT_PRICING)
    input_cost = (prompt_tokens / 1_000) * pricing["input_per_1k"]
    output_cost = (completion_tokens / 1_000) * pricing["output_per_1k"]
    return round(input_cost + output_cost, 8)


def get_pricing_table() -> dict[str, dict[str, float]]:
    """Return a copy of the full MODEL_PRICING dict."""
    return dict(MODEL_PRICING)
