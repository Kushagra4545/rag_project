import hmac
import re
from typing import Annotated
from uuid import UUID, uuid4

import psycopg
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from groq import APIError
from psycopg.rows import dict_row
from pydantic import BaseModel, StringConstraints

from config import settings
from generation.llm import generate, rewrite
from ingestion.chunker import chunk_pages
from ingestion.parser import parse_pdf
from retrieval.embeddings import embed, vector_literal
from retrieval.hybrid_search import hybrid_search
from retrieval.reranker import rerank

app = FastAPI(title="RAG Engine")
MAX_FILE = 15 * 1024 * 1024


def authorize(authorization: Annotated[str, Header()] = ""):
    expected = f"Bearer {settings().rag_service_token}".encode()
    if not hmac.compare_digest(authorization.encode(), expected):
        raise HTTPException(401, "Invalid service credentials.")


class Query(BaseModel):
    user_id: UUID
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class Citation(BaseModel):
    label: int
    document_id: UUID
    name: str
    page: int
    excerpt: str


class Answer(BaseModel):
    answer: str
    sources: list[Citation]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/ingest", dependencies=[Depends(authorize)], status_code=201)
def ingest(user_id: Annotated[UUID, Form()], file: Annotated[UploadFile, File()]):
    data = file.file.read(MAX_FILE + 1)
    if len(data) > MAX_FILE:
        raise HTTPException(413, "PDF exceeds 15 MiB.")
    try:
        chunks = chunk_pages(parse_pdf(data))
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    if len(chunks) > 2500:
        raise HTTPException(422, "PDF exceeds the indexing limit of 2,500 chunks.")

    embeddings = embed([text for _, text in chunks])
    document_id = uuid4()
    name = (file.filename or "document.pdf").replace("\\", "/").split("/")[-1][:255]
    with psycopg.connect(settings().database_url) as db:
        db.execute(
            "INSERT INTO documents (id, user_id, name) VALUES (%s, %s, %s)",
            (document_id, user_id, name),
        )
        with db.cursor() as cursor:
            cursor.executemany(
                "INSERT INTO chunks (id, document_id, page, content, embedding) "
                "VALUES (%s, %s, %s, %s, %s::vector)",
                [
                    (uuid4(), document_id, page, text, vector_literal(vector))
                    for (page, text), vector in zip(chunks, embeddings, strict=True)
                ],
            )
    return {"id": document_id, "name": name, "chunks": len(chunks)}


@app.post("/query", dependencies=[Depends(authorize)], response_model=Answer)
def query(request: Query):
    try:
        search_query = rewrite(request.question)
    except (APIError, ValueError):
        search_query = request.question

    with psycopg.connect(settings().database_url, row_factory=dict_row) as db:
        db.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
        candidates = hybrid_search(db, request.user_id, search_query)
    passages = rerank(request.question, candidates)
    if not passages:
        return Answer(answer="Upload a text-based PDF to ask questions about it.", sources=[])

    try:
        answer = generate(request.question, passages)
    except (APIError, ValueError) as exc:
        raise HTTPException(502, "The language model could not generate an answer.") from exc
    cited = set(re.findall(r"\[([1-9]\d{0,2})\]", answer))
    return Answer(
        answer=answer,
        sources=[
            Citation(label=index, document_id=row["document_id"], name=row["name"],
                     page=row["page"], excerpt=row["content"])
            for index, row in enumerate(passages, start=1)
            if str(index) in cited
        ],
    )
