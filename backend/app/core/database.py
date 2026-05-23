import psycopg
from psycopg_pool import AsyncConnectionPool
from app.core.config import settings

_pool: AsyncConnectionPool | None = None


async def get_pool() -> AsyncConnectionPool:
    global _pool
    if _pool is None:
        _pool = AsyncConnectionPool(
            conninfo=settings.database_url.replace("postgresql+psycopg://", "postgresql://"),
            min_size=2,
            max_size=10,
            open=False,
        )
        await _pool.open()
    return _pool


async def close_pool() -> None:
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None


async def get_conn():
    """FastAPI dependency — yields a psycopg async connection."""
    pool = await get_pool()
    async with pool.connection() as conn:
        yield conn
