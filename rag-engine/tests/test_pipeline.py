import pymupdf
import pytest

from evaluation.metrics import retrieval_metrics
from ingestion.chunker import chunk_pages
from ingestion.parser import parse_pdf
from retrieval.bm25_search import bm25_search
from retrieval.hybrid_search import reciprocal_rank_fusion


def test_pdf_chunks_keep_original_page_number():
    with pymupdf.open() as pdf:
        pdf.new_page()
        page = pdf.new_page()
        page.insert_text((72, 72), "one two three four five")
        pages = parse_pdf(pdf.tobytes())
    assert chunk_pages(pages, size=3, overlap=1) == [(2, "one two three"), (2, "three four five")]


def test_invalid_pdf():
    with pytest.raises(ValueError, match="not a PDF"):
        parse_pdf(b"plain text")


def test_bm25_excludes_nonmatches():
    rows = [{"id": 1, "content": "retrieval model"}, {"id": 2, "content": "network protocol"}]
    assert bm25_search(rows, "RETRIEVAL") == [1]


def test_rank_fusion_and_metrics():
    ids = reciprocal_rank_fusion(["first", "shared"], ["shared", "last"])
    assert ids[0] == "shared"
    assert retrieval_metrics(["shared", "other"], ids, k=1) == {
        "recall_at_k": 0.5, "reciprocal_rank": 1.0,
    }
