import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import swagger from 'swagger-ui-express';
import { ZodError } from 'zod';
import { apiRoutes } from './routes/api.js';
import { openapi } from './openapi.js';

export function createApp(dependencies) {
  const app = express();
  if (dependencies.trustProxy) app.set('trust proxy', dependencies.trustProxy);
  app.use(helmet(), cors({ origin: dependencies.corsOrigin }), express.json({ limit: '32kb' }));
  app.get('/openapi.json', (_req, res) => res.json(openapi));
  app.use('/docs', swagger.serve, swagger.setup(null, { swaggerOptions: { url: '/openapi.json' } }));
  app.use('/api', apiRoutes(dependencies));
  app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));
  app.use((error, _req, res, _next) => {
    if (error instanceof ZodError) return res.status(400).json({ error: 'Invalid input.', issues: error.issues });
    if (error instanceof multer.MulterError) {
      return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: error.message });
    }
    const status = error.status >= 400 && error.status < 600 ? error.status : 500;
    if (status >= 500) console.error(error.name, error.code ?? status);
    const message = status === 500 ? 'Internal server error.' : error.type === 'entity.parse.failed' ? 'Invalid JSON.' : error.message;
    res.status(status).json({ error: message });
  });
  return app;
}
