import { useEffect, useState } from 'react';
import { api } from './api';

interface T { id: string; quote_en: string; quote_ar: string; result_en: string; result_ar: string; sort: number; visible: boolean; verified: boolean }
const BLANK = { quote_en: '', quote_ar: '', result_en: '', result_ar: '', sort: 0, visible: true, verified: false };

export function Testimonials() {
  const [items, setItems] = useState<T[]>([]);
  const [err, setErr] = useState('');
  const [adding, setAdding] = useState(false);
  const load = () => api<T[]>('/admin/testimonials').then(setItems).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  return (
    <section>
      <h1>Client results and feedback</h1>
      <p className="lead">These are the scrolling cards on the site. Add only real words from real clients, with their permission. A card shows a "Sample" tag until you tick <b>Verified real client</b>. While this list is empty, the site shows built-in sample cards.</p>
      <div className="bar"><button className="btn" onClick={() => setAdding(true)}>Add feedback</button></div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="stack">
        {adding && <Card t={{ ...BLANK, id: '', sort: items.length + 1 }} onDone={() => { setAdding(false); load(); }} onCancel={() => setAdding(false)} />}
        {items.map((t) => <Card key={t.id} t={t} onDone={load} />)}
        {!items.length && !adding && <p className="empty">Nothing added yet.</p>}
      </div>
    </section>
  );
}

function Card({ t, onDone, onCancel }: { t: T; onDone: () => void; onCancel?: () => void }) {
  const [v, setV] = useState(t);
  const [msg, setMsg] = useState('');
  const set = <K extends keyof T>(k: K, val: T[K]) => setV((o) => ({ ...o, [k]: val }));
  const dirty = JSON.stringify(v) !== JSON.stringify(t);
  async function save() {
    setMsg('Saving...');
    try {
      const body = { quote_en: v.quote_en, quote_ar: v.quote_ar, result_en: v.result_en, result_ar: v.result_ar, sort: v.sort, visible: v.visible, verified: v.verified };
      if (t.id) await api('/admin/testimonials/' + t.id, { method: 'PATCH', body }); else await api('/admin/testimonials', { method: 'POST', body });
      setMsg('Saved'); onDone();
    } catch (e) { setMsg((e as Error).message); }
  }
  async function del() {
    if (!confirm('Delete this feedback card?')) return;
    try { await api('/admin/testimonials/' + t.id, { method: 'DELETE' }); onDone(); } catch (e) { setMsg((e as Error).message); }
  }
  return (
    <article className="edit">
      <div className="two">
        <label>Quote (English)<textarea rows={3} value={v.quote_en} onChange={(e) => set('quote_en', e.target.value)} /></label>
        <label>الاقتباس (عربي)<textarea rows={3} dir="rtl" lang="ar" value={v.quote_ar} onChange={(e) => set('quote_ar', e.target.value)} /></label>
        <label>Result line (English)<input value={v.result_en} onChange={(e) => set('result_en', e.target.value)} /></label>
        <label>سطر النتيجة (عربي)<input dir="rtl" lang="ar" value={v.result_ar} onChange={(e) => set('result_ar', e.target.value)} /></label>
      </div>
      <div className="row wrap-row">
        <label className="chk"><input type="checkbox" checked={v.visible} onChange={(e) => set('visible', e.target.checked)} /> Show on site</label>
        <label className="chk"><input type="checkbox" checked={v.verified} onChange={(e) => set('verified', e.target.checked)} /> Verified real client (removes the "Sample" tag)</label>
        <label className="inl">Order<input type="number" value={v.sort} onChange={(e) => set('sort', parseInt(e.target.value, 10) || 0)} /></label>
      </div>
      <div className="save-row">
        <button className="btn" disabled={!dirty || (!v.quote_en && !v.quote_ar)} onClick={save}>{t.id ? 'Save' : 'Add'}</button>
        {onCancel && <button className="ghost" onClick={onCancel}>Cancel</button>}
        {t.id && <button className="danger" onClick={del}>Delete</button>}
        <span className={msg === 'Saved' ? 'ok' : 'err'}>{msg}</span>
      </div>
    </article>
  );
}
