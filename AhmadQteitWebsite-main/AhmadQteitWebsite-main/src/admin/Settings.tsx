import { useEffect, useState } from 'react';
import { api } from './api';

const FIELDS: [string, string, string][] = [
  ['video_url', 'Story video link', 'A YouTube or Vimeo link. Shown big under "It started with two words". Empty shows his photo as a placeholder.'],
  ['community_url', 'Community invite link', 'Where the "Join the community" button goes.'],
  ['instagram_url', 'Instagram link', 'The Instagram icon in the footer.'],
];

function Account() {
  const [email, setEmail] = useState('');
  const [cur, setCur] = useState('');
  const [np, setNp] = useState('');
  const [np2, setNp2] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<{ email: string }>('/admin/account').then((d) => setEmail(d.email)).catch(() => {}); }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (np && np !== np2) { setMsg('The two new passwords do not match'); return; }
    setBusy(true); setMsg('');
    try {
      await api('/admin/account', { method: 'PUT', body: { email, current_password: cur, new_password: np } });
      setCur(''); setNp(''); setNp2(''); setMsg('Saved. Use the new details next time you log in.');
    } catch (x) { setMsg((x as Error).message); }
    setBusy(false);
  }
  return (
    <form className="stack narrow" onSubmit={save} style={{ marginTop: 40 }}>
      <h2>Login email and password</h2>
      <p className="lead">Change the email, the password, or both. Your browser can save the new details when you next log in.</p>
      <label>Email<input type="email" name="email" autoComplete="username" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Current password<small>Needed to confirm it is you.</small>
        <input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></label>
      <label>New password<small>At least 12 characters. Leave empty to keep the current one.</small>
        <input type="password" autoComplete="new-password" value={np} onChange={(e) => setNp(e.target.value)} /></label>
      <label>New password again
        <input type="password" autoComplete="new-password" value={np2} onChange={(e) => setNp2(e.target.value)} /></label>
      <div className="save-row"><button className="btn" disabled={busy || !cur || !email}>Save login</button><span className={msg.startsWith('Saved') ? 'ok' : 'err'}>{msg}</span></div>
    </form>
  );
}

export function Settings() {
  const [v, setV] = useState<Record<string, string>>({});
  const [orig, setOrig] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  useEffect(() => { api<{ settings: Record<string, string> }>('/admin/content').then((d) => { setV(d.settings); setOrig(d.settings); }).catch((e) => setMsg(e.message)); }, []);
  const dirty = FIELDS.some(([k]) => (v[k] ?? '') !== (orig[k] ?? ''));
  async function save() {
    setMsg('Saving...');
    try { await api('/admin/settings', { method: 'PUT', body: Object.fromEntries(FIELDS.map(([k]) => [k, v[k] ?? ''])) }); setOrig({ ...v }); setMsg('Saved'); }
    catch (e) { setMsg((e as Error).message); }
  }
  return (
    <section>
      <h1>Settings</h1>
      <p className="lead">Links used across the site. Only http and https links are accepted.</p>
      <div className="stack narrow">
        {FIELDS.map(([k, l, h]) => (
          <label key={k}>{l}<small>{h}</small>
            <input type="url" dir="ltr" placeholder="https://" value={v[k] ?? ''} onChange={(e) => setV((o) => ({ ...o, [k]: e.target.value }))} />
          </label>
        ))}
        <div className="save-row"><button className="btn" disabled={!dirty} onClick={save}>Save settings</button><span className={msg === 'Saved' ? 'ok' : 'err'}>{msg}</span></div>
      </div>
      <Account />
    </section>
  );
}
