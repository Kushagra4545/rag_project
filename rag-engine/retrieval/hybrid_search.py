from collections import defaultdict

from retrieval.bm25_search import bm25_search
from retrieval.embeddings import embed
from retrieval.vector_search import vector_search


def reciprocal_rank_fusion(*rankings: list, k: int = 60) -> list:
    scores = defaultdict(float)
    for ranking in rankings:
        for rank, item in enumerate(dict.fromkeys(ranking), start=1):
            scores[item] += 1 / (k + rank)
    return sorted(scores, key=scores.get, reverse=True)


def hybrid_search(db, user_id, query: str) -> list[dict]:
    rows = db.execute(
        """
        SELECT c.id, c.document_id, c.page, c.content, d.name
        FROM chunks c JOIN documents d ON d.id = c.document_id
        WHERE d.user_id = %s ORDER BY c.id
        """,
        (user_id,),
    ).fetchall()
    if not rows:
        return []
    semantic = vector_search(db, user_id, embed([query], query=True)[0])
    lexical = bm25_search(rows, query)
    by_id = {row["id"]: row for row in rows}
    return [by_id[item] for item in reciprocal_rank_fusion(semantic, lexical)[:24]]
