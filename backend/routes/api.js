import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { authControllers } from '../controllers/auth.js';
import { requireAuth } from '../middleware/auth.js';

const upload = multer({ limits: { fileSize: 15 * 1024 * 1024, files: 1, fields: 0 } });
const question = z.object({ question: z.string().trim().min(1).max(2000) });
const uuid = z.string().uuid();

export function apiRoutes({ db, rag, jwtSecret }) {
  const router = Router();
  const authLimit = rateLimit({ windowMs: 60_000, limit: 10, message: { error: 'Too many sign-in attempts.' } });
  const ragLimit = rateLimit({ windowMs: 60_000, limit: 15, message: { error: 'Too many requests.' } });
  const auth = authControllers(db, jwtSecret);

  router.get('/health', (_req, res) => res.json({ status: 'ok' }));
  router.post('/auth/register', authLimit, auth.register);
  router.post('/auth/login', authLimit, auth.login);
  router.use(requireAuth(jwtSecret));
  router.get('/documents', async (req, res) => {
    res.json(await db.document.findMany({
      where: { userId: req.userId }, orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, createdAt: true },
    }));
  });
  router.post('/documents', ragLimit, upload.single('file'), async (req, res) => {
    if (!req.file || !req.file.originalname.toLowerCase().endsWith('.pdf')) {
      return res.status(400).json({ error: 'Upload a PDF in the file field.' });
    }
    const body = new FormData();
    body.set('user_id', req.userId);
    body.set('file', new Blob([req.file.buffer], { type: 'application/pdf' }), req.file.originalname);
    res.status(201).json(await rag('/ingest', body, false));
  });
  router.delete('/documents/:id', async (req, res) => {
    const result = await db.document.deleteMany({ where: { id: uuid.parse(req.params.id), userId: req.userId } });
    if (!result.count) return res.status(404).json({ error: 'Document not found.' });
    res.sendStatus(204);
  });
  router.post('/query', ragLimit, async (req, res) => {
    res.json(await rag('/query', { user_id: req.userId, ...question.parse(req.body) }));
  });
  return router;
}
