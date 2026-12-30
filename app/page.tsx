import type { Metadata } from 'next';
import Link from 'next/link';
import POPULAR from '../data/popular-tips.json';
import { cities, councilPath, councils, label, publicTips, tipByPath } from '../lib/data';
import { GUIDES } from '../lib/guides';
import { STATES, longDate } from '../lib/site';
export const metadata: Metadata = { title: { absolute: 'Rubbish tips in Australia: fees, opening hours and vouchers' }, description: 'Find your council tip: gate prices, opening hours, public holidays and free vouchers, each read on an official page and dated.', alternates: { canonical: '/' } };
export default function Home() {
  const cs = councils(), tips = new Set(cs.flatMap(publicTips).map(f => f.path)).size, prices = cs.flatMap(c => c.facts).filter(f => f.kind === 'price').length, latest = cs.map(c => c.checked).sort().pop();
  return (
    <div>
      <h1>What the tip costs, and when it is open</h1>
      <p className="mt-3 max-w-prose text-lg leading-relaxed">{prices.toLocaleString('en-AU')} checked prices at {tips} tips across {cs.length} council areas. Each one was read on a council or operator page{latest && `, last checked ${longDate(latest)}`}.</p>
      <form action="/map/" role="search" className="mt-5 max-w-xl">
        <label htmlFor="q" className="font-semibold">Suburb or postcode</label>
        <div className="mt-2 flex gap-2"><input id="q" name="q" type="search" required minLength={3} autoComplete="off" className="min-w-0 flex-1 rounded-lg border border-muted bg-white px-4 py-3" /><button className="rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700">Find a tip</button></div>
      </form>
      <h2>Tips by city</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{cities().map(c => <li key={c.slug}><Link href={`/${c.slug}/`} className="card block font-semibold no-underline">{c.name}</Link></li>)}</ul>
      <h2>Popular tips</h2>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">{POPULAR.map(p => { const t = tipByPath(p); return t && <li key={p}><Link href={p}>{label(t.tip)}</Link></li>; })}</ul>
      <h2>Compare prices and rules</h2>
      <ul className="grid gap-3 sm:grid-cols-2">{GUIDES.map(g => <li key={g.slug} className="card"><Link href={`/guides/${g.slug}/`} className="font-semibold">{g.title}</Link></li>)}</ul>
      <h2>Tips by council</h2>
      {STATES.filter(s => cs.some(c => c.state === s.slug)).map(s => <section key={s.slug}><h3><Link href={`/${s.slug}/`}>{s.name}</Link></h3><ul className="columns-1 gap-6 sm:columns-2 lg:columns-3">{cs.filter(c => c.state === s.slug).sort((a, b) => a.name.localeCompare(b.name)).map(c => <li key={c.key} className="py-1"><Link href={councilPath(c)}>{c.name}</Link></li>)}</ul></section>)}
    </div>
  );
}
