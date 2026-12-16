import { createRoot } from 'react-dom/client';
import { CRM } from './CRM';
import '../admin/admin.css';
import './crm.css';

createRoot(document.getElementById('admin')!).render(<CRM />);
