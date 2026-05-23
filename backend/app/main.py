import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import close_pool, get_pool
from app.api.routes import documents, voice_tone, chat, stats, orders


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await get_pool()

    # Start Telegram bot in a background thread (non-blocking)
    if settings.telegram_bot_token:
        from app.telegram.bot import start_bot
        bot_thread = threading.Thread(target=start_bot, daemon=True)
        bot_thread.start()

    yield

    # Shutdown
    await close_pool()


app = FastAPI(
    title="MarIA FAQ API",
    description="Backend da MarIA FAQ — IA conversacional para farmácias.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(documents.router, prefix="/api/documents", tags=["documents"])
app.include_router(voice_tone.router, prefix="/api/voice-tone", tags=["voice-tone"])
app.include_router(chat.router, prefix="/api/chat", tags=["chat"])
app.include_router(stats.router, prefix="/api/stats", tags=["stats"])
app.include_router(orders.router, prefix="/api/orders", tags=["orders"])


@app.get("/", tags=["health"])
async def root():
    return {"status": "ok", "service": "MarIA FAQ API"}
