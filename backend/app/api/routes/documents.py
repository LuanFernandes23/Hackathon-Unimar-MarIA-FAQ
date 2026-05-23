"""Documents routes — upload PDF, list, delete."""
from __future__ import annotations

import os
import tempfile
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from psycopg import AsyncConnection

from app.core.database import get_conn
from app.langgraph_flows.ingestion import ingestion_graph
from app.models.document import DocumentOut, DocumentUploadResponse

router = APIRouter()


@router.post("/upload", response_model=DocumentUploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    conn: AsyncConnection = Depends(get_conn),
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Apenas arquivos PDF são aceitos.")

    content = await file.read()
    file_size = len(content)

    # Create document record
    doc_id = uuid.uuid4()
    async with conn.cursor() as cur:
        await cur.execute(
            """
            INSERT INTO documents (id, filename, file_size_bytes, status)
            VALUES (%s, %s, %s, 'processing')
            RETURNING id, filename, file_size_bytes, total_chunks, status, rejection_reason, created_at
            """,
            (str(doc_id), file.filename, file_size),
        )
        row = await cur.fetchone()
    await conn.commit()

    doc = DocumentOut(
        id=row[0], filename=row[1], file_size_bytes=row[2],
        total_chunks=row[3], status=row[4], rejection_reason=row[5], created_at=row[6],
    )

    # Save PDF to temp file for PyPDFLoader
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        tmp.write(content)
        tmp_path = tmp.name

    try:
        result = await ingestion_graph.ainvoke({
            "document_id": str(doc_id),
            "file_path": tmp_path,
            "chunks": [],
            "safe_chunks": [],
            "malicious_chunk": None,
            "status": "processing",
            "rejection_reason": None,
            "error": None,
        })
    finally:
        os.unlink(tmp_path)

    if result["status"] == "rejected":
        raise HTTPException(
            status_code=400,
            detail=result.get("rejection_reason", "Documento rejeitado pela análise de segurança."),
        )

    # Reload updated doc
    async with conn.cursor() as cur:
        await cur.execute(
            "SELECT id, filename, file_size_bytes, total_chunks, status, rejection_reason, created_at FROM documents WHERE id=%s",
            (str(doc_id),),
        )
        row = await cur.fetchone()

    updated_doc = DocumentOut(
        id=row[0], filename=row[1], file_size_bytes=row[2],
        total_chunks=row[3], status=row[4], rejection_reason=row[5], created_at=row[6],
    )
    return DocumentUploadResponse(document=updated_doc, message="Documento indexado com sucesso!")


@router.get("", response_model=list[DocumentOut])
async def list_documents(conn: AsyncConnection = Depends(get_conn)):
    async with conn.cursor() as cur:
        await cur.execute(
            "SELECT id, filename, file_size_bytes, total_chunks, status, rejection_reason, created_at "
            "FROM documents WHERE status = 'indexed' ORDER BY created_at DESC"
        )
        rows = await cur.fetchall()
    return [
        DocumentOut(
            id=r[0], filename=r[1], file_size_bytes=r[2],
            total_chunks=r[3], status=r[4], rejection_reason=r[5], created_at=r[6],
        )
        for r in rows
    ]


@router.delete("/{document_id}", status_code=204)
async def delete_document(document_id: uuid.UUID, conn: AsyncConnection = Depends(get_conn)):
    async with conn.cursor() as cur:
        await cur.execute("SELECT id FROM documents WHERE id=%s", (str(document_id),))
        if not await cur.fetchone():
            raise HTTPException(status_code=404, detail="Documento não encontrado.")
        await cur.execute("DELETE FROM documents WHERE id=%s", (str(document_id),))
    await conn.commit()
