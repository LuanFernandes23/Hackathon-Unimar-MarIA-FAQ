"""Stats route — dashboard metrics."""
from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends
from psycopg import AsyncConnection

from app.core.database import get_conn
from app.models.document import StatsOut

router = APIRouter()


@router.get("", response_model=StatsOut)
async def get_stats(conn: AsyncConnection = Depends(get_conn)):
    today = date.today()

    async with conn.cursor() as cur:
        # Atendimentos hoje = sessões únicas (chat_ids distintos com interação hoje)
        await cur.execute(
            "SELECT COUNT(DISTINCT chat_id) FROM telegram_interactions WHERE created_at::date = %s",
            (today,),
        )
        atendimentos = (await cur.fetchone())[0]

        # Pedidos consultados hoje (intents = CONSULTA_PEDIDO)
        await cur.execute(
            "SELECT COUNT(*) FROM telegram_interactions WHERE intent = 'CONSULTA_PEDIDO' AND created_at::date = %s",
            (today,),
        )
        pedidos = (await cur.fetchone())[0]

        # Indexed documents
        await cur.execute("SELECT COUNT(*) FROM documents WHERE status = 'indexed'")
        arquivos = (await cur.fetchone())[0]

        # Total de clientes únicos já atendidos pelo bot (histórico)
        await cur.execute("SELECT COUNT(DISTINCT chat_id) FROM telegram_interactions")
        usuarios_unicos = (await cur.fetchone())[0]

    return StatsOut(
        atendimentos_hoje=atendimentos,
        pedidos_consultados_hoje=pedidos,
        arquivos_indexados=arquivos,
        usuarios_unicos=usuarios_unicos,
    )
