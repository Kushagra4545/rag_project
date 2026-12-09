from retrieval.embeddings import embedding_model
from retrieval.reranker import reranker_model


if __name__ == "__main__":
    embedding_model()
    reranker_model()
    print("Embedding and reranking models are ready.")
