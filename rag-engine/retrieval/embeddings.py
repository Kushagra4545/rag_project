from functools import lru_cache

from config import MODEL_DIRECTORY

MODEL = "BAAI/bge-small-en-v1.5"
QUERY_PREFIX = "Represent this sentence for searching relevant passages: "


@lru_cache
def embedding_model():
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(MODEL, device="cpu", cache_folder=str(MODEL_DIRECTORY))


def embed(texts: list[str], *, query: bool = False) -> list[list[float]]:
    if query:
        texts = [QUERY_PREFIX + text for text in texts]
    return embedding_model().encode(texts, normalize_embeddings=True).tolist()


def vector_literal(embedding: list[float]) -> str:
    return "[" + ",".join(map(str, embedding)) + "]"
