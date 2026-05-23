"""Telegram bot using pyTelegramBotAPI (telebot).

Runs in a daemon thread started from app/main.py.
Session memory: LangGraph chat pipeline (in-process dict keyed by chat_id).
Interactions: persisted to telegram_interactions table for future AI training.
"""
from __future__ import annotations

import asyncio
import logging

import telebot
from telebot.types import Message

from app.core.config import settings

logger = logging.getLogger(__name__)

WELCOME_MESSAGE = """👋 Olá! Eu sou a *MarIA*, assistente virtual da farmácia.

Posso te ajudar com:
📋 Horário de funcionamento
💳 Formas de pagamento
🔄 Política de trocas e devoluções
📦 Status do seu pedido (só me informar o CPF!)
🛒 Disponibilidade de produtos

É só me perguntar! 😊"""


def _run_async(coro):
    """Run an async coroutine from a synchronous (bot handler) context."""
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(coro)
    finally:
        loop.close()


async def _ensure_session(chat_id: int, username: str | None, first_name: str | None):
    from app.core.database import get_pool
    pool = await get_pool()
    async with pool.connection() as conn:
        async with conn.cursor() as cur:
            await cur.execute(
                """
                INSERT INTO telegram_sessions (chat_id, username, first_name)
                VALUES (%s, %s, %s)
                ON CONFLICT (chat_id) DO UPDATE
                    SET last_active = now(),
                        username = EXCLUDED.username
                """,
                (chat_id, username, first_name),
            )
        await conn.commit()


async def _save_interaction(chat_id: int, user_msg: str, bot_response: str, intent: str | None):
    from app.core.database import get_pool
    pool = await get_pool()
    async with pool.connection() as conn:
        async with conn.cursor() as cur:
            await cur.execute(
                """
                INSERT INTO telegram_interactions (chat_id, user_message, bot_response, intent)
                VALUES (%s, %s, %s, %s)
                """,
                (chat_id, user_msg, bot_response, intent),
            )
        await conn.commit()


async def _process_message(chat_id: int, text: str) -> dict:
    from app.langgraph_flows.chat import run_chat
    session_id = f"telegram-{chat_id}"
    return await run_chat(session_id, text)


def start_bot():
    if not settings.telegram_bot_token:
        logger.warning("TELEGRAM_BOT_TOKEN not set — bot will not start.")
        return

    bot = telebot.TeleBot(settings.telegram_bot_token, parse_mode="Markdown")

    @bot.message_handler(commands=["start", "ajuda"])
    def handle_start(message: Message):
        _run_async(_ensure_session(
            message.chat.id,
            message.from_user.username,
            message.from_user.first_name,
        ))
        bot.reply_to(message, WELCOME_MESSAGE)

    @bot.message_handler(func=lambda m: True, content_types=["text"])
    def handle_message(message: Message):
        chat_id = message.chat.id
        user_text = message.text.strip()

        _run_async(_ensure_session(
            chat_id,
            message.from_user.username,
            message.from_user.first_name,
        ))

        # Show typing indicator
        bot.send_chat_action(chat_id, "typing")

        try:
            result = _run_async(_process_message(chat_id, user_text))
            response = result["response"]
            intent = result.get("intent")
        except Exception as exc:
            logger.exception("Error processing message: %s", exc)
            response = "Desculpe, ocorreu um erro. Tente novamente em instantes. 🙏"
            intent = None

        bot.reply_to(message, response)

        # Save interaction asynchronously
        _run_async(_save_interaction(chat_id, user_text, response, intent))

    logger.info("Telegram bot polling started.")
    bot.infinity_polling(timeout=30, long_polling_timeout=20)
