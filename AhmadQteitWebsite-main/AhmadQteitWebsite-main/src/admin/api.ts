import { CRM_CONFIG } from '../app/lib/crm';

const BASE = CRM_CONFIG.endpoint.replace(/\/$/, '');
const KEY = 'aq-admin-token';

export const getToken = () => { try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setToken = (t: string) => { try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch { /* blocked */ } };

export class ApiError extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(BASE + path, {
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getToken() },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path !== '/admin/login') { setToken(''); window.dispatchEvent(new Event('aq-logout')); }
    throw new ApiError(res.status, (data as { error?: string }).error || 'Request failed');
  }
  return data as T;
}

export async function login(email: string, password: string): Promise<void> {
  const r = await api<{ token: string }>('/admin/login', { method: 'POST', body: { email, password } });
  setToken(r.token);
}

export async function downloadCsv(query: string): Promise<void> {
  const res = await fetch(BASE + '/admin/leads.csv?' + query, { headers: { Authorization: 'Bearer ' + getToken() } });
  if (!res.ok) throw new ApiError(res.status, 'Export failed');
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url; a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  URL.revokeObjectURL(url);
}

export interface Lead {
  id: string; name: string; email: string; whatsapp: string; country: string; experience: string; trading_status: string;
  hours_per_week: string; goal: string; story: string | null; score: number; tier: 'A' | 'B' | 'C'; status: string;
  notes: string | null; tags: string[]; follow_up_at: string | null; lang: string | null; source: string | null; created_at: string;
}
export interface Stats {
  totals: { total: number; last7: number; fresh: number; avg_score: number | null; due: number };
  byStatus: { k: string; n: number }[]; byTier: { k: string; n: number }[]; byCountry: { k: string; n: number }[];
  byDay: { k: string; n: number }[]; countries: string[]; tags: string[];
}
export const STATUSES = ['new', 'contacted', 'booked', 'done', 'won', 'lost', 'spam'] as const;
export const LABELS: Record<string, Record<string, string>> = {
  experience: { beginner: 'Beginner', under_1y: 'Under 1 year', '1_3y': '1 to 3 years', '3y_plus': '3+ years' },
  trading_status: { not_started: 'Not started', demo: 'Demo', prop: 'Prop firm', live: 'Live account' },
  hours_per_week: { lt5: 'Under 5 h', '5_10': '5 to 10 h', '10p': '10+ h' },
};
export const label = (group: string, v: string) => LABELS[group]?.[v] ?? v;
