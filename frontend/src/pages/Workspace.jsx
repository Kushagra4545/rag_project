import { lazy, Suspense, useEffect, useState } from 'react';
import { api } from '../services/api.js';

const Answer = lazy(() => import('../components/Answer.jsx'));

export function Workspace({ token, onSignOut }) {
  const [documents, setDocuments] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api('/documents', { token, signal: controller.signal }).then(setDocuments).catch(failure => {
      if (controller.signal.aborted) return;
      if (failure.status === 401) onSignOut();
      else setError(failure.message);
    });
    return () => controller.abort();
  }, [token, onSignOut]);

  async function run(label, action) {
    setPending(label);
    setError('');
    try {
      await action();
    } catch (failure) {
      if (failure.status === 401) onSignOut();
      else setError(failure.message);
    } finally {
      setPending('');
    }
  }

  function upload(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form);
    run('Indexing PDF…', async () => {
      const document = await api('/documents', { method: 'POST', token, body });
      setDocuments(current => [document, ...(current ?? [])]);
      form.reset();
    });
  }

  function remove(id) {
    run('Removing PDF…', async () => {
      await api(`/documents/${id}`, { method: 'DELETE', token });
      setDocuments(current => current.filter(document => document.id !== id));
      setResult(null);
    });
  }

  function ask(event) {
    event.preventDefault();
    const question = new FormData(event.currentTarget).get('question').trim();
    if (!question) return;
    setResult(null);
    run('Searching documents…', async () => {
      setResult(await api('/query', { method: 'POST', token, body: { question } }));
    });
  }

  return <main className="mx-auto max-w-6xl px-5 py-10">
    <header className="mb-8 flex items-center justify-between gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">Document RAG</h1>
      <button onClick={onSignOut}>Sign out</button>
    </header>
    {error && <p className="mb-4 text-red-700" role="alert">{error}</p>}
    <p className="mb-4 text-sm text-slate-700" role="status">{pending}</p>
    <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section className="panel min-w-0">
        <h2 className="text-xl font-semibold">Your PDFs</h2>
        <form className="mt-4 grid gap-3" onSubmit={upload}>
          <label>Text-based PDF<input type="file" name="file" accept=".pdf,application/pdf" required /></label>
          <button className="primary" disabled={Boolean(pending) || documents === null}>Upload PDF</button>
        </form>
        <ul className="mt-4 divide-y divide-slate-200">
          {documents?.map(document => <li key={document.id} className="flex items-center justify-between gap-3 py-3">
            <span className="min-w-0 break-words">{document.name}</span>
            <button className="text-sm" aria-label={`Remove ${document.name}`} disabled={Boolean(pending)}
              onClick={() => remove(document.id)}>Remove</button>
          </li>)}
        </ul>
        {documents?.length === 0 && <p className="mt-3 text-sm text-slate-600">No PDFs uploaded yet.</p>}
      </section>
      <section className="panel min-w-0">
        <h2 className="text-xl font-semibold">Ask your documents</h2>
        <form className="mt-4 grid gap-3" onSubmit={ask}>
          <label>Question<textarea name="question" rows="3" maxLength={2000} required /></label>
          <button className="primary justify-self-start" disabled={Boolean(pending) || !documents?.length}>Ask question</button>
        </form>
        {result && <Suspense fallback={<p role="status">Rendering answer…</p>}>
          <Answer result={result} />
        </Suspense>}
      </section>
    </div>
  </main>;
}
