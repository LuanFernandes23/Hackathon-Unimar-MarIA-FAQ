from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class TelegramSession(BaseModel):
    chat_id: int
    username: Optional[str]
    first_name: Optional[str]
    created_at: datetime
    last_active: datetime


class TelegramInteraction(BaseModel):
    id: uuid.UUID
    chat_id: int
    user_message: str
    bot_response: str
    intent: Optional[str]
    created_at: datetime
