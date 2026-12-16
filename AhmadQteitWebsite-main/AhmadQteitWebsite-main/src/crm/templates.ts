// Message templates for contacting leads. Saved in this browser; editable in the CRM under "Messages".
export interface Template { id: string; name: string; en: string; ar: string }

export const DEFAULTS: Template[] = [
  {
    id: 'first',
    name: 'First reply',
    en: 'Hi {name}, this is Ahmad Qteit. Thank you for your consultation request. I read your answers. Can we talk for a few minutes this week? Tell me what time suits you.',
    ar: 'مرحبًا {name}، معك أحمد اقطيط. شكرًا لطلبك استشارة. اطلعت على إجاباتك. هل يناسبك أن نتحدث بضع دقائق هذا الأسبوع؟ أخبرني بالوقت المناسب لك.',
  },
  {
    id: 'follow',
    name: 'Follow-up',
    en: 'Hi {name}, I am following up on your consultation request. Are you still interested? If yes, tell me a time that works for you.',
    ar: 'مرحبًا {name}، أتابع معك بخصوص طلب الاستشارة. هل ما زلت مهتمًا؟ إن كان كذلك، أخبرني بالوقت المناسب لك.',
  },
  {
    id: 'confirm',
    name: 'Confirm a time',
    en: 'Hi {name}, your consultation is set for {time}. Please reply to confirm. See you then.',
    ar: 'مرحبًا {name}، تم تحديد موعد استشارتك في {time}. يرجى الرد للتأكيد. إلى اللقاء.',
  },
  {
    id: 'later',
    name: 'Not a fit right now',
    en: 'Hi {name}, thank you for your interest. I do not think the mentorship is the right step for you right now. I wish you the best, and you are welcome to ask again later.',
    ar: 'مرحبًا {name}، شكرًا لاهتمامك. لا أرى أن المنتورشيب هو الخطوة المناسبة لك حاليًا. أتمنى لك التوفيق، ويسعدني أن تتواصل معي لاحقًا.',
  },
];

const KEY = 'aq-templates';
export function loadTemplates(): Template[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(v) && v.length) return v; } catch { /* use defaults */ }
  return DEFAULTS;
}
export function saveTemplates(t: Template[]) { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* blocked */ } }

export const fill = (text: string, vars: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
export const waDigits = (n: string) => n.replace(/[^\d]/g, '').replace(/^00/, '');
