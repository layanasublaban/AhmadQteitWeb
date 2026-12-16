import { FormEvent, useState } from 'react';
import { login } from './api';

export function Login({ onDone, title = 'Admin' }: { onDone: () => void; title?: string }) {
  const [em, setEm] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function go(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await login(em, pw); onDone(); } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }
  return (
    <div className="login">
      <form onSubmit={go}>
        <h1>{title}</h1>
        <p>Log in to continue.</p>
        <label>Email<input type="email" name="email" autoFocus autoComplete="username" value={em} onChange={(e) => setEm(e.target.value)} /></label>
        <label>Password<input name="password"  type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" disabled={busy || !pw || !em}>{busy ? 'Checking...' : 'Log in'}</button>
      </form>
    </div>
  );
}
