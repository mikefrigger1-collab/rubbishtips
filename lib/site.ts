export const SITE_URL = 'https://www.rubbishtips.com.au';
export const SITE_NAME = 'RubbishTips';
// Empty until mail forwarding works: the domain had no MX record on 24 Dec 2026. Then set it to hello@rubbishtips.com.au and the contact page is indexed again.
export const EMAIL: string = '';
export const GA_ID = 'G-JRBWSZ0NGY';
export const ADSENSE_CLIENT = 'ca-pub-6736999079825175';
export const FEE_YEAR = '2026-27';
export const UNCHECKED = 'Check with the council';

export const STATES = [
  { slug: 'nsw', code: 'NSW', name: 'New South Wales' },
  { slug: 'vic', code: 'VIC', name: 'Victoria' },
  { slug: 'qld', code: 'QLD', name: 'Queensland' },
  { slug: 'wa', code: 'WA', name: 'Western Australia' },
  { slug: 'sa', code: 'SA', name: 'South Australia' },
  { slug: 'tas', code: 'TAS', name: 'Tasmania' },
  { slug: 'act', code: 'ACT', name: 'Australian Capital Territory' },
  { slug: 'nt', code: 'NT', name: 'Northern Territory' },
];

export const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
