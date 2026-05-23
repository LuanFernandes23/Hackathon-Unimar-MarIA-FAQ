"""Voice tone routes — get and update with guardrail validation."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from psycopg import AsyncConnection

from app.core.database import get_conn
from app.langgraph_flows.voice_tone_guard import check_voice_tone
from app.models.document import VoiceToneIn, VoiceToneOut

router = APIRouter()


@router.get("", response_model=VoiceToneOut)
async def get_voice_tone(conn: AsyncConnection = Depends(get_conn)):
    async with conn.cursor() as cur:
        await cur.execute("SELECT content, updated_at FROM voice_tone_config WHERE id = 1")
        row = await cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Configuração não encontrada.")
    return VoiceToneOut(content=row[0], updated_at=row[1])


@router.post("", response_model=VoiceToneOut)
async def update_voice_tone(
    body: VoiceToneIn,
    conn: AsyncConnection = Depends(get_conn),
):
    # Run guardrail before saving
    result = await check_voice_tone(body.content)

    if result["verdict"] == "REJECTED":
        raise HTTPException(
            status_code=400,
            detail=f"Tom de voz rejeitado: {result['reason']}",
        )

    async with conn.cursor() as cur:
        await cur.execute(
            """
            INSERT INTO voice_tone_config (id, content, updated_at)
            VALUES (1, %s, now())
            ON CONFLICT (id) DO UPDATE
                SET content = EXCLUDED.content,
                    updated_at = now()
            RETURNING content, updated_at
            """,
            (body.content,),
        )
        row = await cur.fetchone()
    await conn.commit()
    return VoiceToneOut(content=row[0], updated_at=row[1])
