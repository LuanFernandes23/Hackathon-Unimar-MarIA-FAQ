from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


# ── Document ────────────────────────────────────────────────────────────────

class DocumentOut(BaseModel):
    id: uuid.UUID
    filename: str
    file_size_bytes: Optional[int]
    total_chunks: int
    status: str
    rejection_reason: Optional[str]
    created_at: datetime


class DocumentUploadResponse(BaseModel):
    document: DocumentOut
    message: str


# ── Voice tone ───────────────────────────────────────────────────────────────

class VoiceToneIn(BaseModel):
    content: str = Field(..., min_length=1, max_length=3000)


class VoiceToneOut(BaseModel):
    content: str
    updated_at: datetime


class VoiceToneGuardrailResponse(BaseModel):
    verdict: str        # "APPROVED" | "REJECTED"
    reason: Optional[str]
    content: Optional[str]


# ── Chat ─────────────────────────────────────────────────────────────────────

class ChatMessageIn(BaseModel):
    message: str
    session_id: str = "web-session"


class ChatMessageOut(BaseModel):
    response: str
    intent: Optional[str]
    session_id: str


# ── Stats ────────────────────────────────────────────────────────────────────

class StatsOut(BaseModel):
    atendimentos_hoje: int
    pedidos_consultados_hoje: int
    arquivos_indexados: int
    usuarios_unicos: int
