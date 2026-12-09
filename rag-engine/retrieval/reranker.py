from functools import lru_cache

from config import MODEL_DIRECTORY

MODEL = "cross-encoder/ms-marco-MiniLM-L-6-v2"


@lru_cache
def reranker_model():
    from sentence_transformers import CrossEncoder

    return CrossEncoder(MODEL, device="cpu", max_length=512, cache_folder=str(MODEL_DIRECTORY))


def rerank(question: str, passages: list[dict], limit: int = 5) -> list[dict]:
    if not passages:
        return []
    scores = reranker_model().predict([(question, row["content"]) for row in passages])
    ranked = sorted(zip(scores, passages), key=lambda pair: pair[0], reverse=True)
    return [row for _, row in ranked[:limit]]
