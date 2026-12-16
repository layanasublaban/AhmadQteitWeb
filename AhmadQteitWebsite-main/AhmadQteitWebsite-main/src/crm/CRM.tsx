import { useEffect, useState } from 'react';
import { getToken } from '../admin/api';
import { Login } from '../admin/Login';
import { Leads } from '../admin/Leads';
import { Today } from './Today';
import { Dashboard } from './Dashboard';
import { Pipeline } from './Pipeline';
import { Messages } from './Messages';

const TABS = [
  ['today', 'Today'],
  ['dashboard', 'Dashboard'],
  ['pipeline', 'Pipeline'],
  ['leads', 'All leads'],
  ['messages', 'Messages'],
] as const;
type Tab = (typeof TABS)[number][0];

export function CRM() {
  const [authed, setAuthed] = useState(!!getToken());
  const [tab, setTab] = useState<Tab>('today');
  useEffect(() => {
    const out = () => setAuthed(false);
    window.addEventListener('aq-logout', out);
    return () => window.removeEventListener('aq-logout', out);
  }, []);
  if (!authed) return <Login title="CRM" onDone={() => setAuthed(true)} />;
  return (
    <div className="shell">
      <header className="top">
        <b className="brand">Ahmad Qteit <span>CRM</span></b>
        <nav>{TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</nav>
        <div className="top-r">
          {location.hash.startsWith('#/') && <a href="#/admin">Site editor</a>}
          <button className="ghost" onClick={() => { sessionStorage.clear(); setAuthed(false); }}>Log out</button>
        </div>
      </header>
      <main>
        {tab === 'today' && <Today />}
        {tab === 'dashboard' && <Dashboard />}
        {tab === 'pipeline' && <Pipeline />}
        {tab === 'leads' && <Leads />}
        {tab === 'messages' && <Messages />}
      </main>
    </div>
  );
}
