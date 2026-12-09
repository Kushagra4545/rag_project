from retrieval.embeddings import vector_literal


def vector_search(db, user_id, embedding, limit: int = 24) -> list:
    # pgvector 0.8+ can continue scanning after the ownership filter.
    db.execute("SET LOCAL hnsw.iterative_scan = 'strict_order'")
    rows = db.execute(
        """
        SELECT c.id
        FROM chunks c
        JOIN documents d ON d.id = c.document_id
        WHERE d.user_id = %s
        ORDER BY c.embedding <=> %s::vector
        LIMIT %s
        """,
        (user_id, vector_literal(embedding), limit),
    ).fetchall()
    return [row["id"] for row in rows]
