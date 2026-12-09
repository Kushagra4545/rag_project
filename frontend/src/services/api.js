const base = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export async function api(path, { method = 'GET', body, token, signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const response = await fetch(`${base}/api${path}`, { method, headers, body, signal });
  if (response.status === 204) return;
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    throw Object.assign(new Error(result?.error ?? 'The server returned an unexpected response.'), {
      status: response.status,
    });
  }
  return result;
}
