import { createRoot } from 'react-dom/client';
import { CRM } from './crm/CRM';
import './admin/admin.css';
import './crm/crm.css';

const m = document.createElement('meta');
m.name = 'robots'; m.content = 'noindex,nofollow';
document.head.appendChild(m);
document.title = 'Ahmad Qteit: CRM';
createRoot(document.getElementById('root')!).render(<CRM />);
