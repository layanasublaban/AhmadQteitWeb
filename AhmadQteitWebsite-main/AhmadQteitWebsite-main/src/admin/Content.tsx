import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import manifest from './manifest.json';

interface Item { key: string; en: string; ar: string; section: string }
type Over = Record<string, { en?: string | null; ar?: string | null }>;
const ORDER = ['Nav', 'Hero', 'Ticker', 'Results', 'Clients', 'Flow', 'Story', 'Community', 'Apply', 'Footer'];
const ITEMS = (manifest as Item[]).map((x, i) => ({ x, i })).sort((a, b) => ORDER.indexOf(a.x.section) - ORDER.indexOf(b.x.section) || a.i - b.i).map((o) => o.x);

export function Content() {
  const [over, setOver] = useState<Over>({});
  const [q, setQ] = useState('');
  const [sec, setSec] = useState('');
  const [onlyEdited, setOnlyEdited] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { api<{ text: Over }>('/admin/content').then((d) => setOver(d.text)).catch((e) => setErr(e.message)); }, []);

  const sections = useMemo(() => [...new Set(ITEMS.map((i) => i.section))], []);
  const list = ITEMS.filter((i) => {
    if (sec && i.section !== sec) return false;
    if (onlyEdited && !over[i.key]) return false;
    const s = q.trim().toLowerCase();
    return !s || i.en.toLowerCase().includes(s) || i.ar.includes(q.trim()) || (over[i.key]?.en ?? '').toLowerCase().includes(s);
  });

  return (
    <section>
      <h1>Site text</h1>
      <p className="lead">Every sentence on the site, in English and Arabic. Change a line and save: it goes live for visitors within a minute. "Reset" brings back the original wording. Number tiles, chart labels and form options are part of the design and are not listed here.</p>
      <div className="bar">
        <input className="search" type="search" placeholder="Search the text" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search text" />
        <select value={sec} onChange={(e) => setSec(e.target.value)} aria-label="Section">
          <option value="">All sections</option>
          {sections.map((s) => <option key={s}>{s}</option>)}
        </select>
        <label className="chk"><input type="checkbox" checked={onlyEdited} onChange={(e) => setOnlyEdited(e.target.checked)} /> Edited only ({Object.keys(over).length})</label>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <p className="meta">{list.length} lines</p>
      <div className="stack">
        {list.map((i) => (
          <Row key={i.key} item={i} cur={over[i.key]} onSaved={(v) => setOver((o) => { const n = { ...o }; if (v) n[i.key] = v; else delete n[i.key]; return n; })} />
        ))}
      </div>
    </section>
  );
}

function Row({ item, cur, onSaved }: { item: Item; cur?: { en?: string | null; ar?: string | null }; onSaved: (v: { en?: string; ar?: string } | null) => void }) {
  const [en, setEn] = useState(cur?.en ?? '');
  const [ar, setAr] = useState(cur?.ar ?? '');
  const [msg, setMsg] = useState('');
  useEffect(() => { setEn(cur?.en ?? ''); setAr(cur?.ar ?? ''); }, [cur?.en, cur?.ar]);
  const dirty = en !== (cur?.en ?? '') || ar !== (cur?.ar ?? '');

  async function save(nextEn: string, nextAr: string) {
    setMsg('Saving...');
    try {
      await api('/admin/text', { method: 'PUT', body: { key: item.key, en: nextEn, ar: nextAr } });
      onSaved(nextEn || nextAr ? { en: nextEn, ar: nextAr } : null);
      setMsg(nextEn || nextAr ? 'Saved' : 'Reset to original');
    } catch (e) { setMsg((e as Error).message); }
  }
  return (
    <article className={'edit' + (cur ? ' edited' : '')}>
      <small className="sec">{item.section}{cur ? ' · edited' : ''}</small>
      <div className="two">
        <div>
          <label>English<textarea rows={Math.min(5, Math.ceil(item.en.length / 60))} value={en} placeholder={item.en} onChange={(e) => setEn(e.target.value)} /></label>
        </div>
        <div>
          <label>العربية<textarea rows={Math.min(5, Math.ceil(item.ar.length / 50))} dir="rtl" lang="ar" value={ar} placeholder={item.ar} onChange={(e) => setAr(e.target.value)} /></label>
        </div>
      </div>
      <div className="save-row">
        <button className="btn" disabled={!dirty} onClick={() => save(en.trim(), ar.trim())}>Save</button>
        {cur && <button className="ghost" onClick={() => { setEn(''); setAr(''); save('', ''); }}>Reset to original</button>}
        <span className={msg.startsWith('Saved') || msg.startsWith('Reset') ? 'ok' : 'err'}>{msg}</span>
      </div>
    </article>
  );
}
