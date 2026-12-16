import { useSyncExternalStore } from 'react';
import { CRM_CONFIG } from './crm';

/**
 * Editable content. The admin panel stores overrides in the database; the site reads them once
 * on load. Text is keyed by its English source string, so every t('English', 'Arabic') on the
 * site can be edited without changing code. If the API is unreachable the built-in text is used.
 */
export interface Testimonial {
  id: number | string;
  quote_en: string;
  quote_ar: string;
  result_en: string;
  result_ar: string;
  verified: boolean;
}
export interface ContentState {
  text: Record<string, { en?: string | null; ar?: string | null }>;
  settings: Record<string, string>;
  testimonials: Testimonial[];
}

let state: ContentState = { text: {}, settings: {}, testimonials: [] };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const getContent = () => state;
export const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
export const useContent = () => useSyncExternalStore(subscribe, getContent, getContent);

export async function loadContent(): Promise<void> {
  if (!CRM_CONFIG.endpoint) return;
  try {
    const res = await fetch(CRM_CONFIG.endpoint.replace(/\/$/, '') + '/public');
    if (!res.ok) return;
    const d = await res.json();
    state = { text: d.text ?? {}, settings: d.settings ?? {}, testimonials: d.testimonials ?? [] };
    emit();
  } catch {
    /* offline: keep built-in text */
  }
}

/** Only plain http(s) links are ever used from the database. */
export function safeUrl(u: string | undefined): string {
  if (!u) return '';
  try {
    const x = new URL(u.trim());
    return x.protocol === 'https:' || x.protocol === 'http:' ? x.toString() : '';
  } catch {
    return '';
  }
}

/** Only YouTube and Vimeo videos can be embedded; any other link is ignored. */
export function toEmbed(u: string): string {
  const url = safeUrl(u);
  if (!url) return '';
  const x = new URL(url);
  const h = x.hostname.replace(/^www\./, '');
  const id = (v: string | null | undefined) => (v && /^[\w-]{6,20}$/.test(v) ? v : '');
  if (h === 'youtu.be') return id(x.pathname.slice(1)) ? `https://www.youtube-nocookie.com/embed/${id(x.pathname.slice(1))}` : '';
  if (h === 'youtube.com' || h === 'm.youtube.com' || h === 'youtube-nocookie.com') {
    if (x.pathname.startsWith('/embed/')) return id(x.pathname.slice(7)) ? `https://www.youtube-nocookie.com/embed/${id(x.pathname.slice(7))}` : '';
    return id(x.searchParams.get('v')) ? `https://www.youtube-nocookie.com/embed/${id(x.searchParams.get('v'))}` : '';
  }
  if (h === 'vimeo.com' || h === 'player.vimeo.com') {
    const m = x.pathname.match(/(\d{6,12})/);
    return m ? `https://player.vimeo.com/video/${m[1]}` : '';
  }
  return '';
}
