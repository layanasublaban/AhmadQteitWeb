/**
 * CRM hookup for the "Book a consultation" form.
 *
 * Connected to Neon: requests are saved in the `leads` table of the
 * ahmad-qteit-website project through the `bookings` function. Swap the URL here
 * to send them to another CRM (Zapier, Make, HubSpot, your own API) instead.
 * While it is empty the form runs in preview mode: nothing is sent, and the
 * exact payload the CRM would receive is shown on screen.
 */
export const CRM_CONFIG = {
  /** The Neon function. Also serves the admin panel API (/admin/*) and the public content (/public). */
  endpoint: 'https://br-calm-math-bh2dp4ws-bookings.compute.c-10.eu-central-1.aws.neon.tech',
  /** score >= A -> tier A, score >= B -> tier B, otherwise tier C (max score is 11) */
  tiers: { A: 8, B: 5 },
  /** long answers earn one extra point each */
  longText: { goal: 60, story: 80 },
};

export interface ApplicationPayload {
  name: string;
  email: string;
  whatsapp: string;
  country: string;
  experience: string;
  trading_status: string;
  hours_per_week: string;
  goal: string;
  story: string;
  consent: true;
  score: number;
  tier: 'A' | 'B' | 'C';
  submitted_at: string;
  lang: 'en' | 'ar';
  source: 'dr-ahmad-qteit-landing';
}

export function tierFor(score: number): 'A' | 'B' | 'C' {
  return score >= CRM_CONFIG.tiers.A ? 'A' : score >= CRM_CONFIG.tiers.B ? 'B' : 'C';
}

export async function sendToCrm(data: ApplicationPayload): Promise<void> {
  const res = await fetch(CRM_CONFIG.endpoint.replace(/\/$/, '') + '/apply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(String(res.status));
}
