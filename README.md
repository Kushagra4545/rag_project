# RAG Project

Upload text-based PDFs, ask questions across your library, and inspect cited passages by page. The React client talks to Express for authentication and document management. FastAPI handles PDF parsing, embeddings, BM25 and pgvector retrieval, reciprocal rank fusion, reranking, and Groq generation.

## Local setup on Windows

Use Node.js 22 and Python 3.11. Create a PostgreSQL database with pgvector 0.8 or later, such as a Neon database, and obtain a Groq API key. Set `DATABASE_URL` to the direct PostgreSQL connection string. Express and FastAPI share this database and `RAG_SERVICE_TOKEN`.

From the repository root in PowerShell:

```powershell
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Put the two distinct generated strings in `JWT_SECRET` and `RAG_SERVICE_TOKEN` and fill in `DATABASE_URL` and `GROQ_API_KEY` in `.env`. Install packages if needed.

```powershell
npm.cmd --prefix frontend ci
npm.cmd --prefix backend ci
npm.cmd --prefix backend run build
```

If a project-local `.venv` already exists, use its Python. To create one on a fresh Windows checkout with the Python launcher:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.\.venv\Scripts\python.exe -m pip install -r rag-engine\requirements.txt
```

Apply the migration from the root. Then start each service in a separate PowerShell terminal, starting from the repository root each time.

```powershell
npm.cmd --prefix backend run db:migrate
```

```powershell
Set-Location rag-engine
..\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

```powershell
npm.cmd --prefix backend start
```

```powershell
npm.cmd --prefix frontend run dev
```

Open [the frontend](http://localhost:5173), register, upload a PDF with selectable text, and ask a question. The CPU models download on first use. To fetch them ahead of time, run `..\.venv\Scripts\python.exe download_models.py` from `rag-engine`. Node API docs are at [Swagger UI](http://localhost:3000/docs/) and the engine exposes [FastAPI docs](http://127.0.0.1:8000/docs).

## Tests and evaluation

```powershell
npm.cmd --prefix backend test
npm.cmd --prefix frontend test
npm.cmd --prefix frontend run build
Set-Location rag-engine
..\.venv\Scripts\python.exe -m pytest
..\.venv\Scripts\python.exe -m evaluation.evaluate ..\datasets\example.jsonl
```

The JSONL evaluation takes captured questions, answers, reference answers, contexts, relevant IDs, and retrieved IDs. It reports recall@5 and reciprocal rank. Add `--judge` for Groq GPT-OSS 20B scoring. Install `requirements-eval.txt` with the venv Python and add `--ragas` for RAGAS faithfulness and context recall. The included example illustrates the expected schema.

See [deployment notes](docs/deployment.md) for the Vercel, Render, and Neon configuration. Docker, SQLite/Redis caching, and scanned-PDF OCR are deferred.
