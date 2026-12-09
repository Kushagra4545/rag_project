import re

from rank_bm25 import BM25Okapi


def tokenize(text: str) -> list[str]:
    return re.findall(r"\w+", text.casefold())


def bm25_search(rows: list[dict], query: str, limit: int = 24) -> list:
    terms = set(tokenize(query))
    if not rows or not terms:
        return []
    corpus = [tokenize(row["content"]) for row in rows]
    if not any(corpus):
        return []
    scores = BM25Okapi(corpus).get_scores(list(terms))
    matches = [index for index, tokens in enumerate(corpus) if terms.intersection(tokens)]
    ranked = sorted(matches, key=lambda index: scores[index], reverse=True)
    return [rows[index]["id"] for index in ranked[:limit]]
