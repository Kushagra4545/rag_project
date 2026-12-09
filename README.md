# RAG Project

Upload text-based PDFs, ask questions across your library, and inspect cited passages by page. The React client talks to Express for authentication and document management. FastAPI handles PDF parsing, embeddings, BM25 and pgvector retrieval, reciprocal rank fusion, reranking, and Groq generation.

## Architecture

- **React + Vite** provides sign-in, PDF uploads, and answers with expandable page citations.
- **Express** authenticates users, manages their document library, and forwards uploads and questions to FastAPI.
- **FastAPI** extracts text and splits each page into chunks of up to 200 words with 40 words of overlap. It combines BM25 keyword search and pgvector similarity search, then reranks the results and sends up to five passages to Groq to generate a cited answer.
- **PostgreSQL** stores users, document metadata, and chunks with page numbers and embeddings. Express and FastAPI share this database.

## Local setup on Windows

Use Node.js 22 and Python 3.11. Create a PostgreSQL database with pgvector 0.8 or later, such as a Neon database, and obtain a Groq API key. Set `DATABASE_URL` to the direct PostgreSQL connection string. Express and FastAPI share this database and `RAG_SERVICE_TOKEN`.

### 1. Configure and install

Open Git Bash in the repository root. Create `.env` if it doesn't already exist, then generate two distinct secrets.

```bash
test -f .env || cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Put the two distinct generated strings in `JWT_SECRET` and `RAG_SERVICE_TOKEN` and fill in `DATABASE_URL` and `GROQ_API_KEY` in `.env`. Install packages if needed.

```bash
npm --prefix frontend ci
npm --prefix backend ci
npm --prefix backend run build
```

If a project-local `.venv` already exists, use its Python. To create one on a fresh Windows checkout with the Python launcher:

```bash
py -3.11 -m venv .venv
./.venv/Scripts/python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cpu
./.venv/Scripts/python.exe -m pip install -r rag-engine/requirements.txt
```

Apply the migration from the repository root.

```bash
npm --prefix backend run db:migrate
```

### 2. Start the services

Use three Git Bash terminals, each starting from the repository root.

**Terminal 1 — RAG engine**

```bash
cd rag-engine
../.venv/Scripts/python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — Express API**

```bash
npm --prefix backend start
```

**Terminal 3 — React frontend**

```bash
npm --prefix frontend run dev
```

Open [the frontend](http://localhost:5173), register, upload a PDF with selectable text, and ask a question. The CPU models download on first use. To fetch them ahead of time, run `../.venv/Scripts/python.exe download_models.py` from `rag-engine`. API documentation is available in [Express Swagger UI](http://localhost:3000/docs/) and [FastAPI Swagger UI](http://127.0.0.1:8000/docs).

If Windows reports `Errno 10048` on port `8000`, open [FastAPI Swagger UI](http://127.0.0.1:8000/docs) to see whether the RAG Engine is already running. If another service owns the port, use `--port 8001` for Uvicorn, set `RAG_URL=http://127.0.0.1:8001` in `.env`, and restart Express.

## View the database

In the [Neon Console](https://console.neon.tech/), select your project and the branch and database used by `DATABASE_URL`. Open **Postgres → Tables** and look under the `public` schema for `users`, `documents`, and `chunks`.

To see how many chunks each uploaded PDF produced, run this in the SQL Editor:

```sql
SELECT d.name, COUNT(c.id) AS chunk_count
FROM documents d
LEFT JOIN chunks c ON c.document_id = d.id
GROUP BY d.id, d.name
ORDER BY d.name;
```

## Tests and evaluation

```bash
npm --prefix backend test
npm --prefix frontend test
npm --prefix frontend run build
cd rag-engine
../.venv/Scripts/python.exe -m pytest
../.venv/Scripts/python.exe -m evaluation.evaluate ../datasets/example.jsonl
```

The JSONL evaluation takes captured questions, answers, reference answers, contexts, relevant IDs, and retrieved IDs. It reports recall@5 and reciprocal rank. Add `--judge` for Groq GPT-OSS 20B scoring. Install `requirements-eval.txt` with the venv Python and add `--ragas` for RAGAS faithfulness and context recall. The included example illustrates the expected schema.

See [deployment notes](docs/deployment.md) for the Vercel, Render, and Neon configuration. Docker, SQLite/Redis caching, and scanned-PDF OCR are deferred.
