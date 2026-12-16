import { useEffect, useState } from 'react';
import { getToken } from './api';
import { Login } from './Login';
import { Content } from './Content';
import { Testimonials } from './Testimonials';
import { Settings } from './Settings';

const TABS = [
  ['content', 'Site text'],
  ['feedback', 'Client feedback'],
  ['settings', 'Settings'],
] as const;
type Tab = (typeof TABS)[number][0];

export function Admin() {
  const [authed, setAuthed] = useState(!!getToken());
  const [tab, setTab] = useState<Tab>('content');
  useEffect(() => {
    const out = () => setAuthed(false);
    window.addEventListener('aq-logout', out);
    return () => window.removeEventListener('aq-logout', out);
  }, []);

  if (!authed) return <Login onDone={() => setAuthed(true)} />;
  return (
    <div className="shell">
      <header className="top">
        <b className="brand">Ahmad Qteit <span>site editor</span></b>
        <nav>
          {TABS.map(([k, l]) => (
            <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
          ))}
        </nav>
        <div className="top-r">
          {location.hash.startsWith('#/') && <a href="#/crm">Open CRM</a>}
          <a href="./" target="_blank" rel="noreferrer">View site</a>
          <button className="ghost" onClick={() => { sessionStorage.clear(); setAuthed(false); }}>Log out</button>
        </div>
      </header>
      <main>
        {tab === 'content' && <Content />}
        {tab === 'feedback' && <Testimonials />}
        {tab === 'settings' && <Settings />}
      </main>
    </div>
  );
}

