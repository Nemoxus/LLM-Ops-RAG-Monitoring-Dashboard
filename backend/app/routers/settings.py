"""
Settings router — manage application configuration at runtime.

Endpoints:
  GET  /api/settings              → AllSettings (API keys masked)
  PUT  /api/settings              → upsert any config section
  POST /api/settings/test-key     → live connection test for a provider
  GET  /api/settings/models       → ordered model list
  PUT  /api/settings/models       → save model order + enabled flags
"""
from __future__ import annotations

import os
import time
from pathlib import Path
from typing import Any

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from loguru import logger
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.app_settings import AppSettings

router = APIRouter()

# ---------------------------------------------------------------------------
# Helpers — find .env file relative to this file's location
# ---------------------------------------------------------------------------
_ENV_PATH = Path(__file__).resolve().parents[3] / ".env"  # backend/.env

DEFAULT_MODELS = [
    {"id": "gemma-4-31b",   "name": "Gemma 4 31B",   "model_string": "google/gemma-4-31b-it:free",              "provider": "openrouter", "enabled": True,  "order": 0},
    {"id": "gemini-2.0-flash", "name": "Gemini 2.0 Flash", "model_string": "gemini-2.0-flash-exp",            "provider": "gemini",     "enabled": True,  "order": 1},
    {"id": "llama-3.3-70b", "name": "Llama 3.3 70B", "model_string": "meta-llama/llama-3.3-70b-instruct:free","provider": "openrouter", "enabled": True,  "order": 2},
    {"id": "qwen3-235b",    "name": "Qwen 3 235B",    "model_string": "qwen/qwen3-235b-a22b:free",              "provider": "openrouter", "enabled": True,  "order": 3},
    {"id": "mistral-7b",    "name": "Mistral 7B",     "model_string": "mistralai/mistral-7b-instruct:free",     "provider": "openrouter", "enabled": False, "order": 4},
]

DEFAULT_RAG = {
    "top_k": 5,
    "similarity_threshold": 0.65,
    "reranking_enabled": False,
    "evaluator_model": "heuristic",
    "max_tokens": 1024,
}

DEFAULT_ANOMALY = {
    "thresholds": [
        {"metric": "Latency (p95)",      "z_score_threshold": 2.5, "severity": "warning"},
        {"metric": "Total Cost",         "z_score_threshold": 2.0, "severity": "critical"},
        {"metric": "Error Rate",         "z_score_threshold": 3.0, "severity": "critical"},
        {"metric": "Hallucination Rate", "z_score_threshold": 2.5, "severity": "warning"},
        {"metric": "Token Count",        "z_score_threshold": 2.5, "severity": "info"},
    ],
    "job_interval_minutes": 5,
    "rolling_window_hours": 24,
}

DEFAULT_PREFS = {
    "default_date_range": "7d",
    "live_feed_enabled": True,
    "compact_mode": False,
    "export_format": "png",
}

# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _mask_key(key: str | None) -> str | None:
    """Return ••••last4 mask, or None if key is empty."""
    if not key or len(key) < 4:
        return None
    return "••••" + key[-4:]


async def _get_setting(db: AsyncSession, key: str) -> Any | None:
    result = await db.execute(select(AppSettings).where(AppSettings.key == key))
    row = result.scalar_one_or_none()
    return row.value if row else None


async def _upsert_setting(db: AsyncSession, key: str, value: Any) -> None:
    result = await db.execute(select(AppSettings).where(AppSettings.key == key))
    row = result.scalar_one_or_none()
    if row:
        row.value = value
    else:
        db.add(AppSettings(key=key, value=value))
    await db.commit()


def _write_env_key(var_name: str, value: str) -> None:
    """Persist key to .env file using python-dotenv set_key."""
    try:
        from dotenv import set_key
        set_key(str(_ENV_PATH), var_name, value)
        logger.info("Updated {} in {}", var_name, _ENV_PATH)
    except Exception as exc:
        logger.warning("Could not write to .env file: {}", exc)


# ---------------------------------------------------------------------------
# Request / Response schemas
# ---------------------------------------------------------------------------

class TestKeyRequest(BaseModel):
    provider: str  # "gemini" | "openrouter"
    api_key: str | None = None  # optional — if omitted, use env var


class SaveSettingsRequest(BaseModel):
    rag_pipeline: dict | None = None
    anomaly: dict | None = None
    preferences: dict | None = None


class SaveApiKeyRequest(BaseModel):
    provider: str   # "gemini" | "openrouter"
    api_key: str


class ModelConfigItem(BaseModel):
    id: str
    name: str
    model_string: str
    provider: str
    enabled: bool
    order: int


# ---------------------------------------------------------------------------
# GET /api/settings
# ---------------------------------------------------------------------------

@router.get("/settings", summary="Get all settings (API keys masked)")
async def get_settings(db: AsyncSession = Depends(get_db)) -> dict:
    gemini_key = os.environ.get("GEMINI_API_KEY", "")
    openrouter_key = os.environ.get("OPENROUTER_API_KEY", "")

    api_keys_saved = await _get_setting(db, "api_keys") or {}

    models = await _get_setting(db, "models") or DEFAULT_MODELS
    rag = await _get_setting(db, "rag_pipeline") or DEFAULT_RAG
    anomaly = await _get_setting(db, "anomaly") or DEFAULT_ANOMALY
    prefs = await _get_setting(db, "preferences") or DEFAULT_PREFS

    return {
        "api_keys": [
            {
                "provider": "gemini",
                "masked_hint": _mask_key(gemini_key),
                "status": "connected" if gemini_key else "not_set",
                "last_tested_at": api_keys_saved.get("gemini_last_tested"),
            },
            {
                "provider": "openrouter",
                "masked_hint": _mask_key(openrouter_key),
                "status": "connected" if openrouter_key else "not_set",
                "last_tested_at": api_keys_saved.get("openrouter_last_tested"),
            },
        ],
        "models": sorted(models, key=lambda m: m.get("order", 0)),
        "rag_pipeline": rag,
        "anomaly": anomaly,
        "preferences": prefs,
    }


# ---------------------------------------------------------------------------
# PUT /api/settings/api-key
# ---------------------------------------------------------------------------

@router.put("/settings/api-key", summary="Save an API key")
async def save_api_key(
    body: SaveApiKeyRequest,
    db: AsyncSession = Depends(get_db),
) -> dict:
    key_val = body.api_key.strip()
    if len(key_val) < 8:
        raise HTTPException(status_code=422, detail="Key too short — minimum 8 characters.")

    if body.provider == "gemini":
        env_var = "GEMINI_API_KEY"
    elif body.provider == "openrouter":
        env_var = "OPENROUTER_API_KEY"
    else:
        raise HTTPException(status_code=422, detail=f"Unknown provider: {body.provider}")

    # Hot-reload into current process
    os.environ[env_var] = key_val
    # Persist to .env file
    _write_env_key(env_var, key_val)

    # Store masked hint in DB (never plaintext)
    saved = await _get_setting(db, "api_keys") or {}
    saved[f"{body.provider}_masked"] = _mask_key(key_val)
    await _upsert_setting(db, "api_keys", saved)

    return {"success": True, "masked_hint": _mask_key(key_val)}


# ---------------------------------------------------------------------------
# PUT /api/settings
# ---------------------------------------------------------------------------

@router.put("/settings", summary="Save rag_pipeline / anomaly / preferences config")
async def save_settings(
    body: SaveSettingsRequest,
    db: AsyncSession = Depends(get_db),
) -> dict:
    updated = []
    if body.rag_pipeline is not None:
        await _upsert_setting(db, "rag_pipeline", body.rag_pipeline)
        updated.append("rag_pipeline")
    if body.anomaly is not None:
        await _upsert_setting(db, "anomaly", body.anomaly)
        updated.append("anomaly")
    if body.preferences is not None:
        await _upsert_setting(db, "preferences", body.preferences)
        updated.append("preferences")
    return {"success": True, "updated": updated}


# ---------------------------------------------------------------------------
# POST /api/settings/test-key
# ---------------------------------------------------------------------------

@router.post("/settings/test-key", summary="Live connection test for a provider")
async def test_api_key(body: TestKeyRequest) -> dict:
    provider = body.provider
    api_key = body.api_key or (
        os.environ.get("GEMINI_API_KEY", "") if provider == "gemini"
        else os.environ.get("OPENROUTER_API_KEY", "")
    )

    if not api_key:
        return {"success": False, "latency_ms": 0, "error": "No API key configured"}

    start = time.monotonic()
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            if provider == "gemini":
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
                resp = await client.post(url, json={
                    "contents": [{"parts": [{"text": "hi"}]}],
                    "generationConfig": {"maxOutputTokens": 1},
                })
            elif provider == "openrouter":
                resp = await client.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={
                        "model": "google/gemma-4-31b-it:free",
                        "messages": [{"role": "user", "content": "hi"}],
                        "max_tokens": 1,
                    },
                )
            else:
                return {"success": False, "latency_ms": 0, "error": f"Unknown provider: {provider}"}

        latency_ms = int((time.monotonic() - start) * 1000)
        if resp.status_code < 400:
            return {"success": True, "latency_ms": latency_ms}
        else:
            return {
                "success": False,
                "latency_ms": latency_ms,
                "error": f"HTTP {resp.status_code}: {resp.text[:200]}",
            }
    except Exception as exc:
        latency_ms = int((time.monotonic() - start) * 1000)
        return {"success": False, "latency_ms": latency_ms, "error": str(exc)}


# ---------------------------------------------------------------------------
# GET /api/settings/models
# ---------------------------------------------------------------------------

@router.get("/settings/models", summary="Ordered model list")
async def get_models(db: AsyncSession = Depends(get_db)) -> list:
    models = await _get_setting(db, "models") or DEFAULT_MODELS
    return sorted(models, key=lambda m: m.get("order", 0))


# ---------------------------------------------------------------------------
# PUT /api/settings/models
# ---------------------------------------------------------------------------

@router.put("/settings/models", summary="Save model order + enabled flags")
async def save_models(
    models: list[ModelConfigItem],
    db: AsyncSession = Depends(get_db),
) -> dict:
    await _upsert_setting(db, "models", [m.model_dump() for m in models])
    return {"success": True, "count": len(models)}
