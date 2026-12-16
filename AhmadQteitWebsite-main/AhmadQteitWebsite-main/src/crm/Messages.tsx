import { useState } from 'react';
import { DEFAULTS, loadTemplates, saveTemplates, Template } from './templates';

export function Messages() {
  const [list, setList] = useState<Template[]>(loadTemplates);
  const [msg, setMsg] = useState('');
  const edit = (i: number, k: keyof Template, v: string) => { setList((l) => l.map((t, j) => (j === i ? { ...t, [k]: v } : t))); setMsg(''); };
  function save() { saveTemplates(list); setMsg('Saved in this browser'); }
  return (
    <section>
      <h1>Messages</h1>
      <p className="lead">Ready messages for contacting leads. Use {'{name}'} for the first name and {'{time}'} for a time you type in before sending. Saved in this browser only.</p>
      <div className="stack narrow">
        {list.map((t, i) => (
          <div key={t.id} className="panelbox">
            <label>Name<input value={t.name} onChange={(e) => edit(i, 'name', e.target.value)} /></label>
            <label>English<textarea rows={3} value={t.en} onChange={(e) => edit(i, 'en', e.target.value)} /></label>
            <label>Arabic<textarea rows={3} dir="rtl" value={t.ar} onChange={(e) => edit(i, 'ar', e.target.value)} /></label>
          </div>
        ))}
        <div className="save-row">
          <button className="btn" onClick={save}>Save messages</button>
          <button className="ghost" onClick={() => { setList(DEFAULTS); setMsg('Reset, press Save to keep'); }}>Reset to default</button>
          <span className="ok">{msg}</span>
        </div>
      </div>
    </section>
  );
}
