# Deployment

- **Neon**. Provision a database and use its direct connection string for migrations and Python. The migration enables pgvector and creates the cosine HNSW index.
- **Render**. Set the root directory to `backend`, build with `npm ci && npm run build`, and start with `npm start`. Apply `npm run db:migrate` as a release step. Set Node 22, `DATABASE_URL`, `JWT_SECRET`, `RAG_SERVICE_TOKEN`, `RAG_URL`, and `CORS_ORIGIN` in the service environment. Set `TRUST_PROXY_HOPS` to the verified number of trusted proxy hops in front of Express.
- **Vercel**. Set the root directory to `frontend`, select Vite, and set `VITE_API_URL` to the HTTPS base URL of Express. Set Express's `CORS_ORIGIN` to the exact Vercel origin.
- **FastAPI**. The local setup binds to loopback. A deployed Express process needs private network connectivity or an authenticated HTTPS route to reach the engine. Share the same `RAG_SERVICE_TOKEN` and `DATABASE_URL`, and configure `GROQ_API_KEY` on the engine only.

BM25 builds its index per query over the caller's chunks. This suits the initial small-library deployment. Groq receives rewritten questions and the passages selected for generation. Check the quota for your Groq account before running batch evaluations.
