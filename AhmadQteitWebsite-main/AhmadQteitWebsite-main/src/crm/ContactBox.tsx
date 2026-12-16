import { useMemo, useState } from 'react';
import { api, Lead } from '../admin/api';
import { fill, loadTemplates, waDigits } from './templates';

const stamp = () => new Date().toISOString().slice(0, 16).replace('T', ' ');

// Contact a lead by WhatsApp or email with a ready message, and log it in the lead's notes.
export function ContactBox({ lead, onSaved }: { lead: Lead; onSaved: (l: Lead) => void }) {
  const templates = useMemo(loadTemplates, []);
  const [tid, setTid] = useState(templates[0]?.id ?? '');
  const [lang, setLang] = useState<'en' | 'ar'>(lead.lang === 'ar' ? 'ar' : 'en');
  const t = templates.find((x) => x.id === tid);
  const base = t ? fill(t[lang], { name: lead.name.split(' ')[0] || lead.name }) : '';
  const [text, setText] = useState(base);
  const [msg, setMsg] = useState('');
  const pick = (id: string, l: 'en' | 'ar') => {
    const tt = templates.find((x) => x.id === id);
    setTid(id); setLang(l);
    if (tt) setText(fill(tt[l], { name: lead.name.split(' ')[0] || lead.name }));
  };

  async function log(channel: string) {
    const line = `[${stamp()}] ${channel}: ${t?.name ?? 'message'}`;
    const notes = line + (lead.notes ? '\n' + lead.notes : '');
    try {
      const l = await api<Lead>('/admin/leads/' + lead.id, { method: 'PATCH', body: { notes, ...(lead.status === 'new' ? { status: 'contacted' } : {}) } });
      onSaved(l); setMsg('Logged in notes');
    } catch (e) { setMsg((e as Error).message); }
  }
  function wa() { window.open(`https://wa.me/${waDigits(lead.whatsapp)}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); log('WhatsApp'); }
  function mail() {
    window.open(`mailto:${lead.email}?subject=${encodeURIComponent('Your consultation request')}&body=${encodeURIComponent(text)}`, '_self');
    log('Email');
  }

  return (
    <div className="contact">
      <h3>Contact</h3>
      <div className="row">
        <select value={tid} onChange={(e) => pick(e.target.value, lang)} aria-label="Message template">
          {templates.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <select value={lang} onChange={(e) => pick(tid, e.target.value as 'en' | 'ar')} aria-label="Message language">
          <option value="en">English</option><option value="ar">Arabic</option>
        </select>
      </div>
      <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} dir="auto" aria-label="Message text" />
      <div className="actions">
        <button className="btn" onClick={wa}>WhatsApp</button>
        <button className="btn alt" onClick={mail}>Email</button>
        <span className="ok">{msg}</span>
      </div>
      <small>Opens the app with your message ready. Nothing is sent until you press send there. Every contact is added to the notes, and a new lead becomes "contacted".</small>
    </div>
  );
}
