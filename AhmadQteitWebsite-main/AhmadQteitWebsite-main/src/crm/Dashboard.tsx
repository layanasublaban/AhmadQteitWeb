import { useEffect, useState } from 'react';
import { api, Stats } from '../admin/api';

export function Dashboard() {
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { api<Stats>('/admin/stats').then(setS).catch((e) => setErr(e.message)); }, []);
  if (err) return <p className="err" role="alert">{err}</p>;
  if (!s) return <p className="meta">Loading...</p>;
  const n = (k: string) => s.byStatus.find((x) => x.k === k)?.n ?? 0;
  const total = s.totals.total;
  const won = n('won');
  const pct = (a: number) => (total ? Math.round((a / total) * 100) : 0);
  const funnel: [string, number][] = [['Received', total], ['Contacted', total - n('new') - n('spam')], ['Booked', n('booked') + n('done') + n('won')], ['Won', won]];
  const maxDay = Math.max(1, ...s.byDay.map((d) => d.n));
  return (
    <section>
      <h1>Dashboard</h1>
      <div className="cards">
        <div className="card"><b>{total}</b><span>Total leads</span></div>
        <div className="card"><b>{s.totals.last7}</b><span>Last 7 days</span></div>
        <div className="card accent"><b>{s.totals.fresh}</b><span>New, not contacted</span></div>
        <div className="card"><b>{pct(won)}%</b><span>Won of all leads</span></div>
        <div className={'card' + (s.totals.due ? ' warn' : '')}><b>{s.totals.due}</b><span>Follow-ups due</span></div>
      </div>
      <div className="grid2">
        <div className="panelbox">
          <h2>Leads per day</h2>
          <div className="spark tall" role="img" aria-label="Leads per day, last 30 days">
            {s.byDay.map((d) => <i key={d.k} title={`${d.k}: ${d.n}`} style={{ height: `${Math.max(4, (d.n / maxDay) * 100)}%`, opacity: d.n ? 1 : 0.3 }} />)}
          </div>
          <small className="dim">Last 30 days</small>
        </div>
        <div className="panelbox">
          <h2>Funnel</h2>
          {funnel.map(([k, v]) => <Bar key={k} k={k} v={v} max={Math.max(1, total)} />)}
        </div>
        <div className="panelbox">
          <h2>Quality (tier)</h2>
          {['A', 'B', 'C'].map((t) => <Bar key={t} k={`Tier ${t}`} v={s.byTier.find((x) => x.k === t)?.n ?? 0} max={Math.max(1, total)} />)}
          <small className="dim">A is the strongest fit by the form answers (score 8 and up).</small>
        </div>
        <div className="panelbox">
          <h2>Top countries</h2>
          {s.byCountry.length === 0 && <p className="empty">No leads yet.</p>}
          {s.byCountry.slice(0, 8).map((c) => <Bar key={c.k} k={c.k} v={c.n} max={Math.max(1, s.byCountry[0]?.n ?? 1)} />)}
        </div>
      </div>
    </section>
  );
}

function Bar({ k, v, max }: { k: string; v: number; max: number }) {
  return (
    <div className="bar2"><span>{k}</span><div><i style={{ width: `${(v / max) * 100}%` }} /></div><b>{v}</b></div>
  );
}
