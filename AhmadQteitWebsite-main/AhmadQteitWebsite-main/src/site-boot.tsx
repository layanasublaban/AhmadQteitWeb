import { createRoot } from 'react-dom/client';
import App from './app/App';
import { LangProvider } from './app/lib/i18n';
import './styles/site.css';
import './styles/flow.css';
import './styles/v4.css';
import './styles/v5.css';

createRoot(document.getElementById('root')!).render(<LangProvider><App /></LangProvider>);
