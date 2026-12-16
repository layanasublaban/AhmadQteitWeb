import { createRoot } from 'react-dom/client';
import { Admin } from './admin/Admin';
import './admin/admin.css';

// The admin lives at /#/admin on the same host as the site, so it is kept out of search engines.
const m = document.createElement('meta');
m.name = 'robots'; m.content = 'noindex,nofollow';
document.head.appendChild(m);
document.title = 'Ahmad Qteit: admin';
createRoot(document.getElementById('root')!).render(<Admin />);
