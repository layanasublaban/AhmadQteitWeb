import { useCallback, useEffect, useState } from 'react';
import { api, label, Lead } from '../admin/api';
import { Drawer, fmt } from '../admin/Leads';

// The daily work list: follow-ups that are due, then new leads nobody has contacted yet (best first).
export function Today() {
  const [due, setDue] = useState<Lead[]>([]);
  const [fresh, setFresh] = useState<Lead[]>([]);
  const [open, setOpen] = useState<Lead | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setErr('');
    try {
      const [a, b] = await Promise.all([
        api<{ rows: Lead[] }>('/admin/leads?followup_due=1&sort=follow_up_at&dir=asc&limit=100'),
        api<{ rows: Lead[] }>('/admin/leads?status=new&sort=score&dir=desc&limit=100'),
      ]);
      setDue(a.rows); setFresh(b.rows);
    } catch (e) { setErr((e as Error).message); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  const saved = (l: Lead) => { setOpen(l); load(); };

  return (
    <section>
      <h1>Today</h1>
      <p className="lead">Who to contact now. Open a lead to send a message in one click.</p>
      {err && <p className="err" role="alert">{err}</p>}
      <List title="Follow-ups due" rows={due} empty={loading ? 'Loading...' : 'Nothing due. Set a follow-up date on a lead to see it here.'} onOpen={setOpen} warn />
      <List title="New, not contacted yet" rows={fresh} empty={loading ? 'Loading...' : 'Every new lead has been contacted.'} onOpen={setOpen} />
      {open && <Drawer lead={open} knownTags={[]} onClose={() => setOpen(null)} onSaved={saved} onRemoved={() => { setOpen(null); load(); }} />}
    </section>
  );
}

function List({ title, rows, empty, onOpen, warn }: { title: string; rows: Lead[]; empty: string; onOpen: (l: Lead) => void; warn?: boolean }) {
  return (
    <div className="qlist">
      <h2>{title} <span className={'cnt' + (warn && rows.length ? ' warn' : '')}>{rows.length}</span></h2>
      {rows.length === 0 && <p className="empty">{empty}</p>}
      {rows.map((l) => (
        <button key={l.id} className="qrow" onClick={() => onOpen(l)}>
          <span className={'tier t-' + l.tier}>{l.tier}</span>
          <span className="who"><b>{l.name}</b><small>{l.country} · {label('experience', l.experience)} · {label('trading_status', l.trading_status)}</small></span>
          <span className="when">{l.follow_up_at ? 'Follow up ' + fmt(l.follow_up_at) : 'Received ' + fmt(l.created_at)}</span>
        </button>
      ))}
    </div>
  );
}
