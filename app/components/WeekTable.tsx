'use client';
import { useEffect, useState } from 'react';
import { type Week, clock } from '../../lib/schedule';
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ZONE: Record<string, string> = { nsw: 'Australia/Sydney', act: 'Australia/Sydney', vic: 'Australia/Melbourne', tas: 'Australia/Hobart', qld: 'Australia/Brisbane', sa: 'Australia/Adelaide', nt: 'Australia/Darwin', wa: 'Australia/Perth' };

// Dates when a tip may not keep its usual week, somewhere in Australia. On these the label makes no claim.
export function holidayRisk(y: number, m: number, d: number, dow: number) { // m from 1, Monday = 0
  if ((m === 12 && d >= 24) || (m === 1 && d <= 3) || (m === 1 && d >= 26 && d <= 28) || (m === 4 && d >= 25 && d <= 27)) return true;
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, k = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * k + 114;
  const off = (Date.UTC(y, m - 1, d) - Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1)) / 864e5;
  if (off >= -3 && off <= 2) return true;
  if (dow === 0) return (m === 3 && d <= 14) || (m === 5 && (d <= 7 || d >= 25)) || (m === 6 && d <= 14) || (m === 8 && d <= 7) || (m === 9 && d >= 22) || (m === 10 && d <= 7) || (m === 11 && d <= 7);
  return (m === 11 && d <= 7 && dow === 1) || (m === 9 && d >= 23 && dow === 4);
}

export default function WeekTable({ week, state }: { week: Week; state: string }) {
  const [now, setNow] = useState<{ dow: number; min: number; risk: boolean }>();
  useEffect(() => {
    const tick = () => {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-AU', { timeZone: ZONE[state], year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, Number(x.value)]));
      const dow = (new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay() + 6) % 7;
      setNow({ dow, min: p.hour * 60 + p.minute, risk: holidayRisk(p.year, p.month, p.day, dow) });
    };
    tick(); const t = setInterval(tick, 60000); return () => clearInterval(t);
  }, [state]);
  const spans = now && week[now.dow], span = now && spans?.find(s => now.min >= s[0] && now.min < s[1]), later = now && spans?.find(s => now.min < s[0]);
  const next = () => { for (let i = 1; i < 8; i++) { const d = (now!.dow + i) % 7, w = week[d]; if (w === null) return ''; if (w.length) return `, opens ${DAYS[d]} ${clock(w[0][0])}`; } return ''; };
  const label = !now ? '' : now.risk ? 'Public holiday period: check the holiday hours before you go' : !spans ? '' : span ? `Open now by the usual hours, closes ${clock(span[1])}` : later ? `Closed now, opens ${clock(later[0])}` : `Closed now${next()}`;
  return (
    <>
      <p className="min-h-6 font-semibold" aria-live="polite">{label && <><span aria-hidden className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${now?.risk ? 'bg-amber-500' : span ? 'bg-brand-600' : 'bg-red-700'}`} />{label}</>}</p>
      <table className="mt-2"><caption className="sr-only">Usual opening hours by day</caption><tbody>{week.map((w, i) => (
        <tr key={i} className={now?.dow === i ? 'bg-brand-50 font-semibold' : ''}><th scope="row" className="py-1.5 text-ink">{DAYS[i]}</th><td className="py-1.5">{w === null ? <span className="font-normal text-muted">No hours listed</span> : w.length ? w.map(s => `${clock(s[0])} to ${clock(s[1])}`).join(', ') : 'Closed'}</td></tr>))}</tbody></table>
    </>
  );
}
