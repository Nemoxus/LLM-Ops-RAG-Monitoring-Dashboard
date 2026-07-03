from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy import create_engine
from app.config import settings
from pgvector.sqlalchemy import Vector  # noqa: F401 — register pgvector type

# ---------------------------------------------------------------------------
# Async engine — used by all FastAPI route handlers
# ---------------------------------------------------------------------------
async_engine = create_async_engine(
    settings.database_url,
    echo=settings.environment == "development",
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)

# ---------------------------------------------------------------------------
# Sync engine — used by Alembic, scripts, and background jobs that cannot
# run inside an async event loop
# ---------------------------------------------------------------------------
sync_engine = create_engine(
    settings.sync_database_url,
    echo=False,
    pool_pre_ping=True,
)

# ---------------------------------------------------------------------------
# Session factories
# ---------------------------------------------------------------------------
AsyncSessionLocal = async_sessionmaker(
    bind=async_engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


# ---------------------------------------------------------------------------
# ORM base class
# ---------------------------------------------------------------------------
class Base(DeclarativeBase):
    pass


# ---------------------------------------------------------------------------
# FastAPI dependency
# ---------------------------------------------------------------------------
async def get_db() -> AsyncSession:  # type: ignore[override]
    """Yield an async DB session and ensure it is closed afterwards."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


# ---------------------------------------------------------------------------
# Startup helper
# ---------------------------------------------------------------------------
async def create_tables() -> None:
    """Create all ORM-mapped tables.  Called once from app lifespan."""
    async with async_engine.begin() as conn:
        # Import models so their metadata is registered before create_all
        import app.models  # noqa: F401
        await conn.run_sync(Base.metadata.create_all)
