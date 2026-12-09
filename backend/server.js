import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { createApp } from './app.js';
import { ragClient } from './services/rag.js';

const env = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  RAG_SERVICE_TOKEN: z.string().min(32),
  RAG_URL: z.string().url().default('http://127.0.0.1:8000'),
  CORS_ORIGIN: z.string().url().default('http://localhost:5173'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  TRUST_PROXY_HOPS: z.coerce.number().int().nonnegative().default(0),
}).parse(process.env);

const app = createApp({
  db: new PrismaClient(), rag: ragClient(env.RAG_URL, env.RAG_SERVICE_TOKEN),
  jwtSecret: env.JWT_SECRET, corsOrigin: env.CORS_ORIGIN, trustProxy: env.TRUST_PROXY_HOPS,
});
app.listen(env.PORT, () => console.log(`API listening on port ${env.PORT}`));
