def retrieval_metrics(expected: list[str], retrieved: list[str], k: int = 5) -> dict:
    if k < 1 or not expected:
        raise ValueError("A positive cutoff and at least one relevant ID are required.")
    top = retrieved[:k]
    relevant = set(expected)
    hits = relevant.intersection(top)
    first = next((rank for rank, item in enumerate(top, 1) if item in relevant), None)
    return {"recall_at_k": len(hits) / len(relevant), "reciprocal_rank": 1 / first if first else 0.0}
