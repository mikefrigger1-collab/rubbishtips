import type { Metadata } from 'next';
import Link from 'next/link';
import Calculator, { CalcRow } from './Calculator';
import Crumbs, { JsonLd } from './Crumbs';
import { FactList, PriceTable, Sources } from './Facts';
import { Council, Fact, councilIndexable, councilPath, factsFor, guideLinks, label, metroOf, nearestCouncils, publicTips, stateBySlug } from '../../lib/data';
import { isHousehold, itemLabel } from '../../lib/format';
import { FEE_YEAR, SITE_URL, UNCHECKED, longDate } from '../../lib/site';

export const councilMeta = (c: Council): Metadata => {
  const v = c.facts.some(f => f.kind === 'voucher'), y = c.facts.some(f => f.kind === 'price' && f.feeYear === FEE_YEAR);
  const lead = (c.facts.find(f => f.kind === 'voucher') || c.facts.find(f => f.kind === 'price'))?.text || '';
  return { title: `${c.name} tip fees, opening hours${v ? ' and vouchers' : ''}${y ? ` ${FEE_YEAR}` : ''}`, description: `${lead} Checked ${longDate(c.checked)}.`.slice(0, 300), alternates: { canonical: councilPath(c) }, robots: councilIndexable(c) ? undefined : { index: false, follow: true } };
};

export default function CouncilView({ c }: { c: Council }) {
  const st = stateBySlug(c.state)!, tips = publicTips(c), path = councilPath(c);
  const prices = c.facts.filter(f => f.kind === 'price');
  // Prices that apply at different sites are shown under the sites they belong to.
  const groups = new Map<string, Fact[]>();
  for (const p of prices) { const k = [...p.facilityIds].sort().join(); groups.set(k, [...(groups.get(k) || []), p]); }
  const main = [...groups.entries()].sort((a, b) => b[1].filter(isHousehold).length - a[1].filter(isHousehold).length)[0];
  const calc: CalcRow[] = (main?.[1] || []).filter(f => isHousehold(f) && !f.exGst && f.amount && f.loadKey !== 'minimum' && /each|per (load|visit|tonne)|transaction/.test(f.unit) && !/surcharge/.test(f.unit)).slice(0, 10).map(f => ({ id: f.id, group: itemLabel(f.itemKey), label: f.load || f.item, amount: f.amount!, unit: f.unit }));
  const names = (k: string) => { const ids = k.split(',').filter(Boolean); return ids.length === 0 ? 'All sites' : ids.map(i => c.facilities.find(f => f.id === i)?.name).filter(Boolean).join(', '); };
  const near = nearestCouncils(c), guides = guideLinks(c), metro = metroOf(c);
  return (
    <article>
      <Crumbs items={[[st.name, `/${st.slug}/`], [c.name, path]]} />
      <h1>{c.name} tips: fees, hours and vouchers</h1>
      {c.intro && <p className="mt-3 max-w-prose text-lg leading-relaxed">{c.intro}</p>}
      <h2>Tips and opening hours</h2>
      <ul className="grid gap-3">
        {tips.map(f => { const fs = factsFor(c, f), h = fs.filter(x => x.kind === 'hours' || (f.type === 'tip-shop' && x.kind === 'tip-shop')); return (
          <li key={f.id} className="card"><Link href={f.path} className="text-lg font-semibold">{label(f)}</Link><p className="note">{f.nick && <>{f.name}<br /></>}{f.address}</p><p className="mt-1">{h.length ? h[0].text : `Hours: ${UNCHECKED.toLowerCase()}`}</p></li>); })}
      </ul>
      <FactList title="Public holidays" facts={c.facts} kinds={['holiday-hours']} />
      <FactList title="Vouchers and free allowance" facts={c.facts} kinds={['voucher']} />
      <h2 id="fees">Fees</h2>
      {[...groups.entries()].sort((a, b) => b[1].length - a[1].length).map(([k, list]) => <section key={k}>{groups.size > 1 && <h3>{names(k)}</h3>}<PriceTable facts={list} /></section>)}
      {!prices.length && <p>{UNCHECKED}. We have not confirmed a price here.</p>}
      {calc.length > 1 && <section><h2>Tip fee calculator</h2>{groups.size > 1 && <p className="mb-3">Prices for {names(main[0])}.</p>}<Calculator rows={calc} /></section>}
      <FactList title="Free to drop off" facts={c.facts} kinds={['free-item']} />
      <FactList title="Who can use the tips" facts={c.facts} kinds={['resident-rule', 'payment']} />
      <FactList title="Not accepted" facts={c.facts} kinds={['refused']} />
      <FactList title="Tip shops" facts={c.facts} kinds={['tip-shop']} />
      <FactList title="Hard rubbish and kerbside collection" facts={c.facts} kinds={['kerbside']} />
      {guides.length > 0 && <section><h2>Compare with other councils</h2><ul className="grid gap-2 sm:grid-cols-2">{guides.map(g => <li key={g.href}><Link href={g.href}>{g.text}</Link></li>)}</ul></section>}
      {(near.length > 0 || metro) && <section><h2>Tips in nearby council areas</h2><ul className="grid gap-2 sm:grid-cols-2">{metro && <li><Link href={`/${metro.slug}/`}>All rubbish tips in {metro.name}</Link></li>}{near.map(n => <li key={n.key}><Link href={councilPath(n)}>{n.name} tips</Link></li>)}</ul></section>}
      <Sources facts={c.facts} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'ItemList', name: `${c.name} tips`, itemListElement: tips.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: label(f), url: SITE_URL + f.path })) }} />
    </article>
  );
}
