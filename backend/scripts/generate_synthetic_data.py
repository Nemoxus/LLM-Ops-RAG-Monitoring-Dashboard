"""
Synthetic Data Generator for LLM RAG Monitoring Dashboard
Generates 90 days of realistic trace data with injected incidents.

Run from: backend/
Usage: python scripts/generate_synthetic_data.py
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import uuid
import random
import numpy as np
from datetime import datetime, timedelta, timezone
from typing import Optional
from faker import Faker
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from loguru import logger

# Load env
from dotenv import load_dotenv
load_dotenv()

from app.database import Base
from app.models.trace import Trace, TraceStatus
from app.models.span import Span, SpanType
from app.models.retrieval import Retrieval
from app.models.evaluation import Evaluation
from app.models.alert import Alert, AlertType, AlertSeverity
from app.models.model_pricing import ModelPricing
from app.services.cost_calculator import MODEL_PRICING

fake = Faker()
rng = np.random.default_rng(42)

# ─── Configuration ────────────────────────────────────────────────────────────
DAYS = 90
BASE_DATE = datetime.now(timezone.utc) - timedelta(days=DAYS)
MODELS = ["gemini-2.0-flash", "gemini-1.5-pro", "gpt-4o-mini", "mistral-7b-free"]
ENDPOINTS = ["/chat", "/search", "/summarize", "/qa"]
USERS = [f"user_{i:04d}" for i in range(1, 201)]

# Incident windows (day offsets from BASE_DATE)
LATENCY_SPIKE_START = 20
LATENCY_SPIKE_END = 22
COST_SPIKE_DAY = 35
QUALITY_DIP_START = 50
QUALITY_DIP_END = 57
ERROR_SPIKE_START = 70
ERROR_SPIKE_END = 71

# ─── Helpers ──────────────────────────────────────────────────────────────────

def is_in_incident(day: int, start: int, end: int) -> bool:
    return start <= day <= end


def requests_for_hour(day_of_week: int, hour: int, base_rate: float = 8.0) -> int:
    """Poisson-distributed requests with weekday/business-hours seasonality."""
    weekday_mult = 1.3 if day_of_week < 5 else 0.5
    hour_mult = (
        1.8 if 9 <= hour <= 17
        else 1.2 if 18 <= hour <= 22
        else 0.4
    )
    lam = base_rate * weekday_mult * hour_mult
    return int(rng.poisson(lam))


def sample_latency(day: int, span_type: str) -> int:
    """Log-normal latency per span type, with spike injection."""
    base_params = {
        "embedding":   (3.5, 0.3),   # ~35ms
        "retrieval":   (4.5, 0.4),   # ~90ms
        "rerank":      (4.0, 0.3),   # ~55ms
        "llm_call":    (6.8, 0.5),   # ~900ms
        "postprocess": (2.5, 0.3),   # ~12ms
    }
    mu, sigma = base_params.get(span_type, (4.0, 0.4))
    latency = int(np.exp(rng.normal(mu, sigma)))
    if is_in_incident(day, LATENCY_SPIKE_START, LATENCY_SPIKE_END):
        latency = int(latency * rng.uniform(3.0, 6.0))
    return max(latency, 1)


def sample_tokens(model: str, day: int) -> tuple[int, int]:
    """Realistic token counts with cost-spike injection."""
    prompt_base = int(rng.lognormal(6.5, 0.6))   # ~650 tokens
    completion_base = int(rng.lognormal(5.5, 0.7))  # ~245 tokens
    if is_in_incident(day, COST_SPIKE_DAY, COST_SPIKE_DAY):
        mult = rng.uniform(5.0, 10.0)
        prompt_base = int(prompt_base * mult)
        completion_base = int(completion_base * mult)
    return max(prompt_base, 50), max(completion_base, 10)


def sample_quality(day: int) -> tuple[float, float]:
    """Beta-distributed quality scores with quality-dip injection."""
    if is_in_incident(day, QUALITY_DIP_START, QUALITY_DIP_END):
        faith = float(rng.beta(1.5, 5.0))   # skewed low
        rel = float(rng.beta(2.0, 4.0))
    else:
        faith = float(rng.beta(7.0, 2.0))   # skewed high
        rel = float(rng.beta(6.0, 2.0))
    return round(min(faith, 1.0), 4), round(min(rel, 1.0), 4)


def sample_status(day: int) -> TraceStatus:
    if is_in_incident(day, ERROR_SPIKE_START, ERROR_SPIKE_END):
        r = rng.random()
        if r < 0.35:
            return TraceStatus.error
        if r < 0.40:
            return TraceStatus.timeout
    else:
        r = rng.random()
        if r < 0.015:
            return TraceStatus.error
        if r < 0.02:
            return TraceStatus.timeout
    return TraceStatus.success


def sample_similarity_scores(top_k: int = 5, day: int = 0) -> list[float]:
    if is_in_incident(day, QUALITY_DIP_START, QUALITY_DIP_END):
        base = float(rng.beta(2.0, 4.0))
    else:
        base = float(rng.beta(6.0, 2.0))
    scores = sorted(
        [round(float(rng.normal(base, 0.05)), 4) for _ in range(top_k)],
        reverse=True
    )
    return [max(0.0, min(1.0, s)) for s in scores]


# ─── Seed model pricing ───────────────────────────────────────────────────────

def seed_model_pricing(session: Session):
    logger.info("Seeding model pricing...")
    for model, pricing in MODEL_PRICING.items():
        existing = session.get(ModelPricing, model)
        if not existing:
            session.add(ModelPricing(
                model=model,
                input_price_per_1k=pricing["input_per_1k"],
                output_price_per_1k=pricing["output_per_1k"],
            ))
    session.commit()
    logger.info(f"Seeded {len(MODEL_PRICING)} model pricing records.")


# ─── Main generation loop ─────────────────────────────────────────────────────

def generate_trace(session: Session, timestamp: datetime, day: int) -> Trace:
    model = random.choices(MODELS, weights=[0.45, 0.15, 0.30, 0.10])[0]
    endpoint = random.choice(ENDPOINTS)
    user_id = random.choice(USERS)
    status = sample_status(day)
    top_k = random.choice([3, 5, 7, 10])

    # Build spans
    span_types_sequence = [
        SpanType.embedding,
        SpanType.retrieval,
        SpanType.rerank,
        SpanType.llm_call,
        SpanType.postprocess,
    ]

    spans = []
    offset = 0
    span_durations = {}
    for stype in span_types_sequence:
        if status == TraceStatus.error and stype == SpanType.llm_call and rng.random() < 0.6:
            break  # fail before LLM call
        dur = sample_latency(day, stype.value)
        span_durations[stype.value] = dur
        spans.append(Span(
            span_id=uuid.uuid4(),
            span_type=stype,
            start_offset_ms=offset,
            duration_ms=dur,
            span_metadata={
                "model": model if stype == SpanType.llm_call else None,
                "top_k": top_k if stype == SpanType.retrieval else None,
            },
        ))
        offset += dur

    total_latency = sum(s.duration_ms for s in spans)
    if status == TraceStatus.timeout:
        total_latency = max(total_latency, 5000 + int(rng.uniform(0, 5000)))

    prompt_tokens, completion_tokens = sample_tokens(model, day)
    pricing = MODEL_PRICING.get(model, {"input_per_1k": 0.0001, "output_per_1k": 0.0002})
    cost = (prompt_tokens / 1000) * pricing["input_per_1k"] + (completion_tokens / 1000) * pricing["output_per_1k"]

    trace = Trace(
        trace_id=uuid.uuid4(),
        timestamp=timestamp,
        user_id=user_id,
        endpoint=endpoint,
        model=model,
        status=status,
        total_latency_ms=total_latency,
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        total_cost_usd=round(cost, 8),
        error_type="upstream_timeout" if status == TraceStatus.timeout else (
            "api_error" if status == TraceStatus.error else None
        ),
    )
    session.add(trace)

    for span in spans:
        span.trace_id = trace.trace_id
        session.add(span)

    # Retrieval record
    sim_scores = sample_similarity_scores(top_k, day)
    retrieval = Retrieval(
        retrieval_id=uuid.uuid4(),
        trace_id=trace.trace_id,
        query_embedding=None,  # no real embedding for synthetic data
        retrieved_doc_ids=[uuid.uuid4() for _ in range(top_k)],
        similarity_scores=sim_scores,
        rerank_scores=[round(s * rng.uniform(0.85, 1.0), 4) for s in sim_scores] if "rerank" in span_durations else None,
        top_k=top_k,
    )
    session.add(retrieval)

    # Evaluation
    if status == TraceStatus.success:
        faith, rel = sample_quality(day)
        is_hallucination = faith < 0.35
        evaluation = Evaluation(
            eval_id=uuid.uuid4(),
            trace_id=trace.trace_id,
            faithfulness_score=faith,
            relevance_score=rel,
            hallucination_flag=is_hallucination,
            evaluator_model="heuristic",
        )
        session.add(evaluation)

    return trace


def inject_alerts(session: Session):
    """Create alert records for each injected incident."""
    base = BASE_DATE

    alerts = [
        Alert(
            alert_id=uuid.uuid4(),
            alert_type=AlertType.latency_spike,
            severity=AlertSeverity.critical,
            triggered_at=base + timedelta(days=LATENCY_SPIKE_START, hours=2),
            resolved_at=base + timedelta(days=LATENCY_SPIKE_END, hours=23),
            description="Latency spike detected: avg latency increased 4.5x. Cause: vector DB migration.",
        ),
        Alert(
            alert_id=uuid.uuid4(),
            alert_type=AlertType.cost_spike,
            severity=AlertSeverity.critical,
            triggered_at=base + timedelta(days=COST_SPIKE_DAY, hours=10),
            resolved_at=base + timedelta(days=COST_SPIKE_DAY, hours=22),
            description="Cost spike: token usage 7x normal. Cause: runaway retry loop in LLM call handler.",
        ),
        Alert(
            alert_id=uuid.uuid4(),
            alert_type=AlertType.quality_drop,
            severity=AlertSeverity.warning,
            triggered_at=base + timedelta(days=QUALITY_DIP_START, hours=0),
            resolved_at=base + timedelta(days=QUALITY_DIP_END, hours=23),
            description="Quality degradation: avg faithfulness dropped from 0.82 to 0.31. Cause: embedding model drift detected.",
        ),
        Alert(
            alert_id=uuid.uuid4(),
            alert_type=AlertType.error_rate_spike,
            severity=AlertSeverity.critical,
            triggered_at=base + timedelta(days=ERROR_SPIKE_START, hours=14),
            resolved_at=base + timedelta(days=ERROR_SPIKE_END, hours=6),
            description="Error rate spike: 35% of requests failing. Cause: upstream LLM API outage.",
        ),
    ]
    for a in alerts:
        session.add(a)
    session.commit()
    logger.info(f"Injected {len(alerts)} incident alerts.")


def main():
    sync_db_url = os.environ.get(
        "SYNC_DATABASE_URL",
        "postgresql://postgres:postgres@localhost:5432/llm_monitoring"
    )
    engine = create_engine(sync_db_url, echo=False)
    Base.metadata.create_all(engine)
    SessionLocal = sessionmaker(bind=engine)

    with SessionLocal() as session:
        seed_model_pricing(session)
        inject_alerts(session)

        total_traces = 0
        logger.info(f"Generating {DAYS} days of synthetic data...")

        for day_offset in range(DAYS):
            current_date = BASE_DATE + timedelta(days=day_offset)
            day_of_week = current_date.weekday()

            for hour in range(24):
                n_requests = requests_for_hour(day_of_week, hour)

                for _ in range(n_requests):
                    minute = random.randint(0, 59)
                    second = random.randint(0, 59)
                    ts = current_date.replace(hour=hour, minute=minute, second=second, microsecond=0)
                    generate_trace(session, ts, day_offset)
                    total_traces += 1

                # Commit every hour to avoid huge transactions
                session.commit()

            if (day_offset + 1) % 10 == 0:
                logger.info(f"  Day {day_offset + 1}/{DAYS} done. Total traces so far: {total_traces:,}")

        logger.success(f"✅ Generation complete! Total traces: {total_traces:,}")


if __name__ == "__main__":
    main()
