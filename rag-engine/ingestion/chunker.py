def chunk_pages(
    pages: list[tuple[int, str]], size: int = 200, overlap: int = 40
) -> list[tuple[int, str]]:
    if not 0 <= overlap < size:
        raise ValueError("Overlap must be smaller than the chunk size.")
    chunks = []
    for page, content in pages:
        words = content.split()
        for start in range(0, len(words), size - overlap):
            end = start + size
            chunks.append((page, " ".join(words[start:end])))
            if end >= len(words):
                break
    return chunks
