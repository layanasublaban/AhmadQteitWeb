import { useCallback, useEffect, useState } from 'react';
import { api, label, Lead } from '../admin/api';
import { Drawer } from '../admin/Leads';

const COLS = ['new', 'contacted', 'booked', 'done', 'won', 'lost'] as const;

// Board view: drag a card to another column (or use the menu on the card) to move it along.
export function Pipeline() {
  const [rows, setRows] = useState<Lead[]>([]);
  const [open, setOpen] = useState<Lead | null>(null);
  const [err, setErr] = useState('');
  const [over, setOver] = useState('');
  const load = useCallback(() => {
    api<{ rows: Lead[] }>('/admin/leads?sort=score&dir=desc&limit=500').then((r) => setRows(r.rows.filter((x) => x.status !== 'spam'))).catch((e) => setErr(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function move(id: string, status: string) {
    const cur = rows.find((r) => r.id === id);
    if (!cur || cur.status === status) return;
    setRows((r) => r.map((x) => (x.id === id ? { ...x, status } : x)));
    try { await api('/admin/leads/' + id, { method: 'PATCH', body: { status } }); }
    catch (e) { setErr((e as Error).message); load(); }
  }

  return (
    <section>
      <h1>Pipeline</h1>
      <p className="lead">Drag a card to move it, or use the menu on the card. Best leads are on top.</p>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="board">
        {COLS.map((c) => {
          const list = rows.filter((r) => r.status === c);
          return (
            <div key={c} className={'col' + (over === c ? ' over' : '')}
              onDragOver={(e) => { e.preventDefault(); setOver(c); }} onDragLeave={() => setOver('')}
              onDrop={(e) => { e.preventDefault(); setOver(''); move(e.dataTransfer.getData('text/plain'), c); }}>
              <h3><span className={'pill sm s-' + c}>{c}</span><b>{list.length}</b></h3>
              {list.map((l) => (
                <div key={l.id} className="kcard" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', l.id)}>
                  <button className="kmain" onClick={() => setOpen(l)}>
                    <span><span className={'tier t-' + l.tier}>{l.tier}</span> <b>{l.name}</b></span>
                    <small>{l.country} · {label('experience', l.experience)}</small>
                  </button>
                  <select value={l.status} onChange={(e) => move(l.id, e.target.value)} aria-label={'Move ' + l.name}>
                    {[...COLS, 'spam'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              ))}
              {list.length === 0 && <p className="empty sm">Empty</p>}
            </div>
          );
        })}
      </div>
      {open && <Drawer lead={open} knownTags={[]} onClose={() => setOpen(null)} onSaved={(l) => { setOpen(l); setRows((r) => r.map((x) => (x.id === l.id ? l : x))); }} onRemoved={(id) => { setOpen(null); setRows((r) => r.filter((x) => x.id !== id)); }} />}
    </section>
  );
}
