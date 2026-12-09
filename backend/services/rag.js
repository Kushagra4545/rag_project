export function ragClient(url, token) {
  return async (path, body, json = true) => {
    const headers = { Authorization: `Bearer ${token}` };
    if (json) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetch(new URL(path, url), {
        method: 'POST', headers, body: json ? JSON.stringify(body) : body,
        signal: AbortSignal.timeout(180_000),
      });
    } catch {
      throw Object.assign(new Error('RAG service is unavailable or timed out.'), { status: 503 });
    }
    const result = await response.json();
    if (!response.ok) {
      const userError = [400, 413, 422].includes(response.status) && typeof result.detail === 'string';
      throw Object.assign(new Error(userError ? result.detail : 'RAG processing failed.'), {
        status: userError ? response.status : 502,
      });
    }
    return result;
  };
}
