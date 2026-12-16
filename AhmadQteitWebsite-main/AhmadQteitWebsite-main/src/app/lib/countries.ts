/** ISO codes for the country list. Names come from Intl.DisplayNames in the active language. */
export const ARAB = ['JO', 'SA', 'AE', 'KW', 'QA', 'BH', 'OM', 'EG', 'IQ', 'SY', 'LB', 'PS', 'YE', 'LY', 'TN', 'DZ', 'MA', 'SD', 'MR', 'SO', 'DJ', 'KM'];
export const OTHERS = [
  'TR', 'CY', 'GB', 'IE', 'DE', 'FR', 'ES', 'IT', 'NL', 'BE', 'CH', 'AT', 'SE', 'NO', 'DK', 'FI', 'PL', 'PT', 'GR', 'RO', 'BG', 'UA', 'RU',
  'US', 'CA', 'MX', 'BR', 'AR', 'CL', 'CO', 'AU', 'NZ', 'IN', 'PK', 'BD', 'ID', 'MY', 'SG', 'TH', 'VN', 'PH', 'CN', 'JP', 'KR',
  'ZA', 'NG', 'KE', 'GH', 'ET',
];

function names(lang: string) {
  try {
    return new Intl.DisplayNames([lang], { type: 'region' });
  } catch {
    return null;
  }
}

export interface CountryOpt { value: string; label: string }

/** value is always the English name (clean for the CRM); label follows the language. */
export function countryOptions(lang: 'en' | 'ar'): { arab: CountryOpt[]; other: CountryOpt[] } {
  const en = names('en'), loc = names(lang);
  const mk = (c: string): CountryOpt => ({ value: en?.of(c) || c, label: loc?.of(c) || en?.of(c) || c });
  const sort = (a: CountryOpt, b: CountryOpt) => a.label.localeCompare(b.label, lang);
  return { arab: ARAB.map(mk).sort(sort), other: OTHERS.map(mk).sort(sort) };
}
