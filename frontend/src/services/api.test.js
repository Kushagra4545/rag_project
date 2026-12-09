import { afterEach, expect, it, vi } from 'vitest';
import { api } from './api.js';

afterEach(() => vi.unstubAllGlobals());

it('sends the bearer token and leaves multipart encoding to the browser', async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: 'document' }), { status: 201 }));
  vi.stubGlobal('fetch', fetch);
  const body = new FormData();
  body.set('file', new Blob(['pdf']), 'file.pdf');

  await expect(api('/documents', { method: 'POST', token: 'session', body }))
    .resolves.toEqual({ id: 'document' });
  expect(fetch).toHaveBeenCalledWith('/api/documents', {
    headers: { Authorization: 'Bearer session' }, body, method: 'POST', signal: undefined,
  });
});
