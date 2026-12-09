import { useState } from 'react';
import { api } from '../services/api.js';

export function AuthPage({ onSignIn }) {
  const [register, setRegister] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError('');
    try {
      const session = await api(register ? '/auth/register' : '/auth/login', { method: 'POST', body });
      onSignIn(session.token);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return <main className="mx-auto mt-20 max-w-md px-5">
    <p className="text-sm font-semibold text-teal-800">Document RAG</p>
    <h1 className="mt-3 text-4xl font-semibold tracking-tight">{register ? 'Create an account' : 'Sign in'}</h1>
    <form className="panel mt-6 grid gap-4" onSubmit={submit}>
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" minLength={12}
        autoComplete={register ? 'new-password' : 'current-password'} required /></label>
      {register && <p className="text-sm text-slate-600">Use at least 12 characters.</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button className="primary" disabled={pending}>{pending ? 'Please wait…' : register ? 'Register' : 'Sign in'}</button>
      <button type="button" disabled={pending} onClick={() => { setRegister(!register); setError(''); }}>
        {register ? 'Use an existing account' : 'Create an account'}
      </button>
    </form>
  </main>;
}
