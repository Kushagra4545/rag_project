import pymupdf

def parse_pdf(data: bytes) -> list[tuple[int, str]]:
    if b"%PDF-" not in data[:1024]:
        raise ValueError("The uploaded file is not a PDF.")
    try:
        with pymupdf.open(stream=data, filetype="pdf") as document:
            if document.needs_pass:
                raise ValueError("Password-protected PDFs are unsupported.")
            if len(document) > 250:
                raise ValueError("PDFs are limited to 250 pages.")
            pages = []
            for index, page in enumerate(document, start=1):
                content = page.get_text(sort=True).replace("\x00", "").strip()
                if content:
                    pages.append((index, content))
    except (pymupdf.FileDataError, RuntimeError) as exc:
        raise ValueError("The PDF could not be read.") from exc
    if not pages:
        raise ValueError("No selectable text found. Upload a text-based PDF.")
    return pages
