import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ContactBox } from '../crm/ContactBox';
import { api, downloadCsv, label, Lead, LABELS, Stats, STATUSES } from './api';

interface Filters {
  q: string; status: string[]; tier: string[]; country: string[]; experience: string[]; trading_status: string[];
  hours_per_week: string[]; lang: string[]; min_score: string; max_score: string; from: string; to: string;
  tag: string; has_notes: boolean; followup_due: boolean; sort: string; dir: 'asc' | 'desc';
}
const EMPTY: Filters = {
  q: '', status: [], tier: [], country: [], experience: [], trading_status: [], hours_per_week: [], lang: [], min_score: '', max_score: '',
  from: '', to: '', tag: '', has_notes: false, followup_due: false, sort: 'created_at', dir: 'desc',
};
const PAGE = 25;

function toQuery(f: Filters, extra: Record<string, string> = {}) {
  const p = new URLSearchParams();
  (['status', 'tier', 'country', 'experience', 'trading_status', 'hours_per_week', 'lang'] as const).forEach((k) => f[k].length && p.set(k, f[k].join(',')));
  (['q', 'min_score', 'max_score', 'from', 'to', 'tag'] as const).forEach((k) => f[k] && p.set(k, f[k]));
  if (f.has_notes) p.set('has_notes', '1');
  if (f.followup_due) p.set('followup_due', '1');
  p.set('sort', f.sort); p.set('dir', f.dir);
  Object.entries(extra).forEach(([k, v]) => p.set(k, v));
  return p.toString();
}
const active = (f: Filters) =>
  (['status', 'tier', 'country', 'experience', 'trading_status', 'hours_per_week', 'lang'] as const).reduce((n, k) => n + f[k].length, 0) +
  (['q', 'min_score', 'max_score', 'from', 'to', 'tag'] as const).filter((k) => f[k]).length + Number(f.has_notes) + Number(f.followup_due);

export const fmt = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function Leads() {
  const [f, setF] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<Stats | null>(null);
  const [open, setOpen] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [showF, setShowF] = useState(() => window.innerWidth > 900);
  const timer = useRef<number>();

  const loadStats = useCallback(() => api<Stats>('/admin/stats').then(setStats).catch((e) => setErr(e.message)), []);
  const load = useCallback(async () => {
    setLoading(true); setErr('');
    try {
      const r = await api<{ rows: Lead[]; total: number }>('/admin/leads?' + toQuery(f, { limit: String(PAGE), offset: String(page * PAGE) }));
      setRows(r.rows); setTotal(r.total);
    } catch (e) { setErr((e as Error).message); }
    setLoading(false);
  }, [f, page]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { window.clearTimeout(timer.current); timer.current = window.setTimeout(load, f.q ? 300 : 0); return () => window.clearTimeout(timer.current); }, [load, f.q]);

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => { setF((o) => ({ ...o, [k]: v })); setPage(0); };
  const toggle = (k: 'status' | 'tier' | 'country' | 'experience' | 'trading_status' | 'hours_per_week' | 'lang', v: string) =>
    set(k, f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]);
  const sortBy = (k: string) => { setF((o) => ({ ...o, sort: k, dir: o.sort === k && o.dir === 'desc' ? 'asc' : 'desc' })); setPage(0); };
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const count = (k: string) => stats?.byStatus.find((s) => s.k === k)?.n ?? 0;

  function saved(l: Lead) {
    setRows((r) => r.map((x) => (x.id === l.id ? l : x)));
    setOpen(l); loadStats();
  }
  function removed(id: string) { setOpen(null); setRows((r) => r.filter((x) => x.id !== id)); setTotal((t) => t - 1); loadStats(); }

  return (
    <section>
      <div className="cards">
        <Card n={stats?.totals.total} l="Total leads" />
        <Card n={stats?.totals.last7} l="Last 7 days" />
        <Card n={stats?.totals.fresh} l="New, not contacted" accent />
        <Card n={stats?.totals.avg_score ?? '-'} l="Average score (max 11)" />
        <Card n={stats?.totals.due} l="Follow-ups due" warn={!!stats?.totals.due} onClick={() => set('followup_due', !f.followup_due)} />
      </div>
      {stats && <Spark days={stats.byDay} />}

      <div className="pipe" role="group" aria-label="Pipeline">
        {STATUSES.map((s) => (
          <button key={s} className={'pill s-' + s + (f.status.includes(s) ? ' on' : '')} onClick={() => toggle('status', s)}>
            {s}<b>{count(s)}</b>
          </button>
        ))}
      </div>

      <div className="bar">
        <input className="search" type="search" placeholder="Search name, email, WhatsApp, goal, notes" value={f.q} onChange={(e) => set('q', e.target.value)} aria-label="Search leads" />
        <button className="ghost" onClick={() => setShowF(!showF)}>Filters{active(f) ? ` (${active(f)})` : ''}</button>
        {active(f) > 0 && <button className="ghost" onClick={() => { setF(EMPTY); setPage(0); }}>Clear</button>}
        <button className="btn" onClick={() => downloadCsv(toQuery(f)).catch((e) => setErr(e.message))}>Export CSV</button>
      </div>

      {showF && stats && (
        <div className="filters">
          <Group title="Tier" opts={['A', 'B', 'C']} sel={f.tier} on={(v) => toggle('tier', v)} />
          <Group title="Experience" opts={Object.keys(LABELS.experience)} name={(v) => label('experience', v)} sel={f.experience} on={(v) => toggle('experience', v)} />
          <Group title="Current situation" opts={Object.keys(LABELS.trading_status)} name={(v) => label('trading_status', v)} sel={f.trading_status} on={(v) => toggle('trading_status', v)} />
          <Group title="Hours per week" opts={Object.keys(LABELS.hours_per_week)} name={(v) => label('hours_per_week', v)} sel={f.hours_per_week} on={(v) => toggle('hours_per_week', v)} />
          <Group title="Language" opts={['en', 'ar']} name={(v) => (v === 'ar' ? 'Arabic' : 'English')} sel={f.lang} on={(v) => toggle('lang', v)} />
          <Group title="Country" opts={stats.countries} sel={f.country} on={(v) => toggle('country', v)} empty="No leads yet" />
          <div className="grp">
            <h4>Score</h4>
            <div className="row">
              <input type="number" min={0} max={11} placeholder="Min" value={f.min_score} onChange={(e) => set('min_score', e.target.value)} />
              <input type="number" min={0} max={11} placeholder="Max" value={f.max_score} onChange={(e) => set('max_score', e.target.value)} />
            </div>
          </div>
          <div className="grp">
            <h4>Date received</h4>
            <div className="row">
              <input type="date" value={f.from} onChange={(e) => set('from', e.target.value)} aria-label="From" />
              <input type="date" value={f.to} onChange={(e) => set('to', e.target.value)} aria-label="To" />
            </div>
          </div>
          <div className="grp">
            <h4>More</h4>
            <label className="chk"><input type="checkbox" checked={f.has_notes} onChange={(e) => set('has_notes', e.target.checked)} /> Has notes</label>
            <label className="chk"><input type="checkbox" checked={f.followup_due} onChange={(e) => set('followup_due', e.target.checked)} /> Follow-up due</label>
            {stats.tags.length > 0 && (
              <select value={f.tag} onChange={(e) => set('tag', e.target.value)} aria-label="Tag">
                <option value="">Any tag</option>
                {stats.tags.map((t) => <option key={t}>{t}</option>)}
              </select>
            )}
          </div>
        </div>
      )}

      {err && <p className="err" role="alert">{err}</p>}
      <p className="meta">{loading ? 'Loading...' : `${total} lead${total === 1 ? '' : 's'}`}</p>

      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <Th k="created_at" cur={f} on={sortBy}>Received</Th>
              <Th k="name" cur={f} on={sortBy}>Name</Th>
              <Th k="country" cur={f} on={sortBy}>Country</Th>
              <th>Experience</th><th>Situation</th><th>Hours</th>
              <Th k="score" cur={f} on={sortBy}>Score</Th>
              <Th k="status" cur={f} on={sortBy}>Status</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} onClick={() => setOpen(l)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(l)} className={open?.id === l.id ? 'sel' : ''}>
                <td data-l="Received">{fmt(l.created_at)}</td>
                <td data-l="Name"><b>{l.name}</b><small>{l.email}</small></td>
                <td data-l="Country">{l.country}</td>
                <td data-l="Experience">{label('experience', l.experience)}</td>
                <td data-l="Situation">{label('trading_status', l.trading_status)}</td>
                <td data-l="Hours">{label('hours_per_week', l.hours_per_week)}</td>
                <td data-l="Score"><span><span className={'tier t-' + l.tier}>{l.tier}</span> {l.score}</span></td>
                <td data-l="Status"><span className={'pill sm s-' + l.status}>{l.status}</span></td>
              </tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={8} className="empty">{active(f) ? 'No leads match these filters.' : 'No leads yet. New booking requests from the site appear here.'}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="pager">
          <button className="ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page + 1} of {pages}</span>
          <button className="ghost" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}

      {open && <Drawer lead={open} knownTags={stats?.tags ?? []} onClose={() => setOpen(null)} onSaved={saved} onRemoved={removed} />}
    </section>
  );
}

function Card({ n, l, accent, warn, onClick }: { n?: number | string; l: string; accent?: boolean; warn?: boolean; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return <Tag className={'card' + (accent ? ' accent' : '') + (warn ? ' warn' : '')} onClick={onClick}><b>{n ?? '...'}</b><span>{l}</span></Tag>;
}

function Spark({ days }: { days: { k: string; n: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.n));
  return (
    <div className="spark" role="img" aria-label="Leads per day, last 30 days">
      {days.map((d) => <i key={d.k} title={`${d.k}: ${d.n}`} style={{ height: `${Math.max(4, (d.n / max) * 100)}%`, opacity: d.n ? 1 : 0.3 }} />)}
      <small>Last 30 days</small>
    </div>
  );
}

function Group({ title, opts, sel, on, name, empty }: { title: string; opts: string[]; sel: string[]; on: (v: string) => void; name?: (v: string) => string; empty?: string }) {
  return (
    <div className="grp">
      <h4>{title}</h4>
      <div className="chips">
        {opts.length === 0 && <small>{empty}</small>}
        {opts.map((o) => <button key={o} className={'chip' + (sel.includes(o) ? ' on' : '')} onClick={() => on(o)} aria-pressed={sel.includes(o)}>{name ? name(o) : o}</button>)}
      </div>
    </div>
  );
}

function Th({ k, cur, on, children }: { k: string; cur: Filters; on: (k: string) => void; children: string }) {
  const is = cur.sort === k;
  return <th className="sortable" onClick={() => on(k)} aria-sort={is ? (cur.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>{children}{is ? (cur.dir === 'asc' ? ' ▲' : ' ▼') : ''}</th>;
}

export function Drawer({ lead, knownTags, onClose, onSaved, onRemoved }: { lead: Lead; knownTags: string[]; onClose: () => void; onSaved: (l: Lead) => void; onRemoved: (id: string) => void }) {
  const [status, setStatus] = useState(lead.status);
  const [tier, setTier] = useState(lead.tier);
  const [notes, setNotes] = useState(lead.notes ?? '');
  const [tags, setTags] = useState(lead.tags.join(', '));
  const [fu, setFu] = useState(lead.follow_up_at ? new Date(lead.follow_up_at).toISOString().slice(0, 16) : '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    setStatus(lead.status); setTier(lead.tier); setNotes(lead.notes ?? ''); setTags(lead.tags.join(', '));
    setFu(lead.follow_up_at ? new Date(lead.follow_up_at).toISOString().slice(0, 16) : ''); setMsg('');
  }, [lead.id]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);

  const dirty = useMemo(() => status !== lead.status || tier !== lead.tier || notes !== (lead.notes ?? '') || tags !== lead.tags.join(', ') || fu !== (lead.follow_up_at ? new Date(lead.follow_up_at).toISOString().slice(0, 16) : ''), [status, tier, notes, tags, fu, lead]);

  async function save() {
    setBusy(true); setMsg('');
    try {
      const l = await api<Lead>('/admin/leads/' + lead.id, {
        method: 'PATCH',
        body: { status, tier, notes, tags: tags.split(',').map((t) => t.trim()).filter(Boolean), follow_up_at: fu ? new Date(fu).toISOString() : null },
      });
      onSaved(l); setMsg('Saved');
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  }
  async function del() {
    if (!confirm(`Delete ${lead.name}? This cannot be undone.`)) return;
    try { await api('/admin/leads/' + lead.id, { method: 'DELETE' }); onRemoved(lead.id); } catch (e) { setMsg((e as Error).message); }
  }

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={'Lead ' + lead.name}>
        <header>
          <div><h2>{lead.name}</h2><small>{fmt(lead.created_at)} · {lead.lang === 'ar' ? 'Arabic' : 'English'} form</small></div>
          <button className="ghost" onClick={onClose} aria-label="Close">✕</button>
        </header>
        <ContactBox lead={lead} onSaved={onSaved} />
        <dl>
          <dt>WhatsApp</dt><dd dir="ltr">{lead.whatsapp}</dd>
          <dt>Email</dt><dd dir="ltr">{lead.email}</dd>
          <dt>Country</dt><dd>{lead.country}</dd>
          <dt>Experience</dt><dd>{label('experience', lead.experience)}</dd>
          <dt>Current situation</dt><dd>{label('trading_status', lead.trading_status)}</dd>
          <dt>Hours per week</dt><dd>{label('hours_per_week', lead.hours_per_week)}</dd>
          <dt>Score</dt><dd><span className={'tier t-' + lead.tier}>{lead.tier}</span> {lead.score} / 11</dd>
        </dl>
        <h3>Goal</h3><p className="quote" dir="auto">{lead.goal}</p>
        {lead.story && (<><h3>Their trading journey</h3><p className="quote" dir="auto">{lead.story}</p></>)}
        <h3>Your follow-up</h3>
        <label>Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        </label>
        <label>Tier
          <select value={tier} onChange={(e) => setTier(e.target.value as 'A' | 'B' | 'C')}><option>A</option><option>B</option><option>C</option></select>
        </label>
        <label>Follow up on<input type="datetime-local" value={fu} onChange={(e) => setFu(e.target.value)} /></label>
        <label>Tags (comma separated)<input value={tags} onChange={(e) => setTags(e.target.value)} list="known-tags" placeholder="vip, prop-firm" /></label>
        <datalist id="known-tags">{knownTags.map((t) => <option key={t} value={t} />)}</datalist>
        <label>Notes<textarea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} dir="auto" /></label>
        <div className="save-row">
          <button className="btn" disabled={busy || !dirty} onClick={save}>{busy ? 'Saving...' : 'Save changes'}</button>
          <span className={msg === 'Saved' ? 'ok' : 'err'}>{msg}</span>
          <button className="danger" onClick={del}>Delete lead</button>
        </div>
      </aside>
    </>
  );
}
