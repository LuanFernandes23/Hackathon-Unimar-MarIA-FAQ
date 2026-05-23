"""pgvector CRUD helpers — all ops use raw psycopg3 for maximum control."""

from __future__ import annotations

import uuid
from typing import TYPE_CHECKING

from pgvector.psycopg import register_vector_async

from app.core.database import get_pool
from app.core.config import settings

if TYPE_CHECKING:
    import psycopg


async def store_chunks(
    document_id: uuid.UUID,
    contents: list[str],
    embeddings: list[list[float]],
) -> None:
    pool = await get_pool()
    async with pool.connection() as conn:
        await register_vector_async(conn)
        async with conn.cursor() as cur:
            for idx, (content, emb) in enumerate(zip(contents, embeddings)):
                await cur.execute(
                    """
                    INSERT INTO chunks (document_id, content, embedding, chunk_index)
                    VALUES (%s, %s, %s::vector, %s)
                    """,
                    (str(document_id), content, emb, idx),
                )
        await conn.commit()


async def search_similar_chunks(query_embedding: list[float], top_k: int | None = None) -> list[dict]:
    k = top_k or settings.rag_top_k
    pool = await get_pool()
    async with pool.connection() as conn:
        await register_vector_async(conn)
        async with conn.cursor() as cur:
            await cur.execute(
                """
                SELECT c.content, c.chunk_index, d.filename,
                       1 - (c.embedding <=> %s::vector) AS similarity
                FROM chunks c
                JOIN documents d ON c.document_id = d.id
                WHERE d.status = 'indexed'
                ORDER BY c.embedding <=> %s::vector
                LIMIT %s
                """,
                (query_embedding, query_embedding, k),
            )
            rows = await cur.fetchall()
    return [
        {
            "content": r[0],
            "chunk_index": r[1],
            "filename": r[2],
            "similarity": float(r[3]),
        }
        for r in rows
    ]


async def delete_chunks_by_document(document_id: uuid.UUID) -> None:
    pool = await get_pool()
    async with pool.connection() as conn:
        async with conn.cursor() as cur:
            await cur.execute(
                "DELETE FROM chunks WHERE document_id = %s",
                (str(document_id),),
            )
        await conn.commit()
