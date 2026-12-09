import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';

const userId = '7ca582ee-f217-416d-a107-f26b2dfe1234';
const documentId = 'b8e24889-586f-483e-8c76-a60a754eabcd';
const jwtSecret = 'test-secret-with-at-least-32-characters';

function setup() {
  const db = { document: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) } };
  const rag = vi.fn().mockResolvedValue({ answer: 'Answer [1]', sources: [] });
  const app = createApp({ db, rag, jwtSecret });
  const token = jwt.sign({}, jwtSecret, { subject: userId, algorithm: 'HS256' });
  return { app, db, rag, token };
}

describe('API ownership and input validation', () => {
  it('rejects unauthenticated questions', async () => {
    const { app, rag } = setup();
    await request(app).post('/api/query').send({ question: 'A question' }).expect(401);
    expect(rag).not.toHaveBeenCalled();
  });

  it('takes ownership from the verified token', async () => {
    const { app, rag, token } = setup();
    await request(app).post('/api/query').auth(token, { type: 'bearer' })
      .send({ question: '  A question  ', user_id: documentId }).expect(200);
    expect(rag).toHaveBeenCalledWith('/query', { user_id: userId, question: 'A question' });
  });

  it('scopes deletes to the caller', async () => {
    const { app, db, token } = setup();
    await request(app).delete(`/api/documents/${documentId}`).auth(token, { type: 'bearer' }).expect(404);
    expect(db.document.deleteMany).toHaveBeenCalledWith({ where: { id: documentId, userId } });
  });
});
