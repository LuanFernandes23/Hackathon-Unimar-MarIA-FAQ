"""Orders route — fake pharmacy system API for tool calling."""
from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException
from psycopg import AsyncConnection

from app.core.database import get_conn
from app.models.order import OrderOut, OrdersResponse

router = APIRouter()


@router.get("/{cpf}", response_model=OrdersResponse)
async def get_orders_by_cpf(cpf: str, conn: AsyncConnection = Depends(get_conn)):
    clean_cpf = cpf.replace(".", "").replace("-", "").replace(" ", "")
    if len(clean_cpf) != 11 or not clean_cpf.isdigit():
        raise HTTPException(status_code=400, detail="CPF inválido.")

    async with conn.cursor() as cur:
        await cur.execute(
            """
            SELECT id, cpf, order_number, status, products, total_value, estimated_delivery, created_at
            FROM fake_orders
            WHERE cpf = %s
            ORDER BY created_at DESC
            """,
            (clean_cpf,),
        )
        rows = await cur.fetchall()

    if not rows:
        raise HTTPException(status_code=404, detail="Nenhum pedido encontrado para este CPF.")

    orders = [
        OrderOut(
            id=r[0],
            cpf=r[1],
            order_number=r[2],
            status=r[3],
            products=r[4] if isinstance(r[4], list) else json.loads(r[4]),
            total_value=float(r[5]),
            estimated_delivery=r[6],
            created_at=r[7],
        )
        for r in rows
    ]
    return OrdersResponse(cpf=cpf, orders=orders, total=len(orders))
