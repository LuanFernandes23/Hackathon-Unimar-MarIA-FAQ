from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Any, Optional

from pydantic import BaseModel


class OrderProduct(BaseModel):
    nome: str
    quantidade: int
    valor_unitario: float


class OrderOut(BaseModel):
    id: uuid.UUID
    cpf: str
    order_number: str
    status: str
    products: list[dict[str, Any]]
    total_value: float
    estimated_delivery: Optional[date]
    created_at: datetime


class OrdersResponse(BaseModel):
    cpf: str
    orders: list[OrderOut]
    total: int
