"""
APScheduler setup — registers and manages all background jobs.
"""
from __future__ import annotations

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from loguru import logger

# Single shared scheduler instance
scheduler = AsyncIOScheduler(timezone="UTC")


def start_scheduler() -> None:
    """Register all background jobs and start the scheduler.

    Called once from the FastAPI lifespan context manager.
    """
    # Import here to avoid circular imports at module load time
    from app.jobs.anomaly_job import run_anomaly_detection  # noqa: PLC0415
    from app.jobs.projection_job import run_projection_job  # noqa: PLC0415

    # Anomaly detection — every 5 minutes
    scheduler.add_job(
        run_anomaly_detection,
        trigger="interval",
        minutes=5,
        id="anomaly_detection",
        name="Anomaly Detection",
        replace_existing=True,
        misfire_grace_time=60,
    )

    # UMAP projection — every 30 minutes
    scheduler.add_job(
        run_projection_job,
        trigger="interval",
        minutes=30,
        id="umap_projection",
        name="UMAP Projection",
        replace_existing=True,
        misfire_grace_time=300,
    )

    scheduler.start()
    logger.info(
        "Scheduler started. Jobs registered: {}",
        [job.id for job in scheduler.get_jobs()],
    )


def shutdown_scheduler() -> None:
    """Gracefully shut down the scheduler.

    Called once from the FastAPI lifespan context manager on exit.
    """
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("Scheduler shut down.")
