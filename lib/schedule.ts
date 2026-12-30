import type { Fact } from './data';
// Turns checked opening-hours wording into a week, or returns nothing. Every word must be understood:
// an unknown word, two facts that disagree, or a site-within-a-site means no table, and the wording stands on its own.
export type Span = [number, number]; // minutes after midnight
export type Week = (Span[] | null)[]; // Monday first; [] is closed, null means the source does not say
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const NOTE = /^(the )?(last|arrive|no (vehicles|weighed|booking)|vehicles must|all (customers|vehicles)|you must|gates|closes promptly|light vehicle entry|trucks?|customers must|on saturdays and sundays, arrive|check with|wood waste|the tip face closes)/;
// Services inside a site with hours of their own. They are left out of the table; their wording still shows on the page.
const SIDE = /asbestos|mulch|containers for change|weighbridge|chemical disposal centre|regulated waste/;
const PART = /asbestos|mulch|green waste|shop|yard|crushing|lists|page|guide|scheme|depot as|\bsrc\b|recycle centre|recovery yard|weighbridge|rediscovery|community recycling centre|disposal centre|drop.?off|council|website|booklet|refund|bin compound|core facility/;
type Tok = { t: 'days'; d: number[] } | { t: 'time'; s: Span } | { t: 'closed' } | { t: 'except' } | { t: 'others' };

const clean = (s: string) => s.toLowerCase().replace(/(\d)\.(\d\d)/g, '$1:$2').replace(/(\d) (am|pm)\b/g, '$1$2').replace(/\b12 ?noon\b|\bmidday\b|\bnoon\b/g, '12pm').replace(/\b(mon|tues|wednes|thurs|fri|satur|sun)days\b/g, '$1day');
const mins = (h: string, m: string | undefined, ap: string) => (Number(h) % 12 + (ap === 'pm' ? 12 : 0)) * 60 + Number(m || 0);

function tokens(s: string): Tok[] | undefined {
  const out: Tok[] = []; let r = s.trim();
  const day = DAYS.join('|');
  while (r) {
    let m: RegExpMatchArray | null;
    if ((m = r.match(/^(\d{1,2})(?::(\d\d))?(am|pm) (?:to|until) (\d{1,2})(?::(\d\d))?(am|pm)/))) { const a = mins(m[1], m[2], m[3]), b = mins(m[4], m[5], m[6]); if (a >= b || a < 180) return; out.push({ t: 'time', s: [a, b] }); }
    else if ((m = r.match(new RegExp(`^(${day}) to (${day})\\b`)))) { const a = DAYS.indexOf(m[1]), b = DAYS.indexOf(m[2]), d: number[] = []; for (let i = a; ; i = (i + 1) % 7) { d.push(i); if (i === b) break; } out.push({ t: 'days', d }); }
    else if ((m = r.match(new RegExp(`^(${day})\\b`)))) out.push({ t: 'days', d: [DAYS.indexOf(m[1])] });
    else if ((m = r.match(/^(7 days a week|seven days a week|7 days|seven days|every day|daily|365 days a year)\b/))) out.push({ t: 'days', d: [0, 1, 2, 3, 4, 5, 6] });
    else if ((m = r.match(/^weekdays\b/))) out.push({ t: 'days', d: [0, 1, 2, 3, 4] });
    else if ((m = r.match(/^weekends\b/))) out.push({ t: 'days', d: [5, 6] });
    else if ((m = r.match(/^(and |but )?(is |it is )?(closed?|closes)\b/))) out.push({ t: 'closed' });
    else if ((m = r.match(/^(all )?other days\b/))) out.push({ t: 'others' });
    // Holidays never change the usual week; the page shows the holiday wording beside the table.
    else if ((m = r.match(/^(, )?(and |including |excluding |except |except on |on |other than )*((listed )?public holidays|good friday|christmas day|boxing day|anzac day|new year's day)\b/))) { /* holiday */ }
    else if ((m = r.match(/^except (?:on )?(?=(monday|tuesday|wednesday|thursday|friday|saturday|sunday))/))) out.push({ t: 'except' });
    else if ((m = r.match(/^(,|;|and\b|from\b|on\b|only\b|every\b|open\b|the\b)/))) { /* joining word */ }
    else return;
    r = r.slice(m[0].length).trim();
  }
  return out;
}

function read(text: string): Week | undefined {
  const week: Week = Array(7).fill(null); let any = false;
  const put = (d: number[], s: Span[]) => { for (const i of d) { if (week[i] && JSON.stringify(week[i]) !== JSON.stringify(s)) return false; week[i] = s; } return true; };
  for (const raw of clean(text).split(/\.\s+|\.$/).map(s => s.trim()).filter(Boolean)) {
    if (NOTE.test(raw)) continue;
    const m = raw.match(/^(.*?)\b(?:is open|are open|opens|open)\b(?: to residents)?(.*)$/);
    const body = m ? m[2] : /^(it is |closed)/.test(raw) ? raw : undefined;
    if (body === undefined || (m && (PART.test(m[1]) || /\bclosed\b/.test(m[1])))) return;
    const cut = body.replace(/,? (with|and) (the )?(last|gates|no) .*$/, '').replace(/ since \d.*$/, '').replace(/; gates close.*$/, '');
    const toks = tokens(cut); if (!toks) return;
    const only = /\bonly\b/.test(cut), first = toks.find(t => t.t === 'time' || t.t === 'days');
    const timeFirst = first?.t === 'time';
    let days: number[] = [], times: Span[] = [], shut = false, exc = false; const off: number[] = [];
    const flush = () => { const ok = days.length && times.length ? put(days, times) : !days.length && !times.length; if (days.length && times.length) any = true; days = []; times = []; return Boolean(ok); };
    let rest = false;
    for (const t of toks) {
      if (t.t === 'closed') { if (!flush()) return; shut = true; exc = false; }
      else if (t.t === 'others') { if (!shut) return; rest = true; }
      else if (t.t === 'except') exc = true;
      else if (t.t === 'days') { if (shut || exc) off.push(...t.d); else { if (!timeFirst && times.length && !flush()) return; days.push(...t.d); } }
      else { if (shut || exc) return; if (timeFirst && days.length && !flush()) return; times.push(t.s); }
    }
    if (exc && !shut) days = days.filter(d => !off.includes(d));
    if (!flush() || !put(off, [])) return;
    if (rest || (only && any)) for (let i = 0; i < 7; i++) week[i] ??= [];
  }
  return any || week.some(d => d) ? week : undefined;
}

export function weekFor(facts: Fact[]): Week | undefined {
  const hours = facts.filter(f => f.kind === 'hours' && f.customer !== 'commercial' && !NOTE.test(clean(f.text)) && !SIDE.test(clean(f.text)) && (!f.item || /^week(day|end) hours$/.test(f.item)));
  if (!hours.length) return;
  const week: Week = Array(7).fill(null);
  for (const f of hours) {
    const w = read(f.text); if (!w) return;
    for (let i = 0; i < 7; i++) { if (!w[i]) continue; if (week[i] && JSON.stringify(week[i]) !== JSON.stringify(w[i])) return; week[i] = w[i]; }
  }
  return week.some(d => d?.length) ? week : undefined;
}
export const clock = (m: number) => m === 720 ? '12 noon' : `${Math.floor(m / 60) % 12 || 12}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''}${m < 720 ? 'am' : 'pm'}`;
