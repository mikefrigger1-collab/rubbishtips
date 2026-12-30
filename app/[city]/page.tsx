import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Crumbs, { JsonLd } from '../components/Crumbs';
import { Council, cities, cityIndexable, councilPath, councils, councilsInCity, factsFor, label, publicTips, stateBySlug, stateIndexable, tipByPath } from '../../lib/data';
import { GUIDES, METROS, guideCityIndexable } from '../../lib/guides';
import { isHousehold, money } from '../../lib/format';
import { SITE_URL, STATES, UNCHECKED } from '../../lib/site';

type P = { params: Promise<{ city: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => [...cities().map(c => ({ city: c.slug })), ...STATES.map(s => ({ city: s.slug }))];

const load = (slug: string) => {
  const st = stateBySlug(slug); if (st) return { name: st.name, list: councils().filter(c => c.state === slug), city: undefined, index: stateIndexable(slug) };
  const city = cities().find(c => c.slug === slug); return city && { name: city.name, list: councilsInCity(city), city, index: cityIndexable(city) };
};
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { city } = await params, d = load(city); if (!d) return {};
  return { title: `Rubbish tips in ${d.name}: fees, opening hours and vouchers`, description: d.list.length ? `Tip fees, opening hours and free vouchers for ${d.list.map(c => c.name).slice(0, 6).join(', ')}, read on council pages and dated.` : `Tips and transfer stations in ${d.name}.`, alternates: { canonical: `/${city}/` }, robots: d.index ? undefined : { index: false, follow: true } };
}
const cheapest = (c: Council) => c.facts.find(f => f.kind === 'price' && f.itemKey === 'general-waste' && isHousehold(f) && f.customer !== 'non-resident' && f.amount);

export default async function Page({ params }: P) {
  const { city: slug } = await params, d = load(slug); if (!d) notFound();
  const list = [...d.list].sort((a, b) => a.name.localeCompare(b.name));
  const unchecked = d.city?.locations.filter(l => !tipByPath(`/${d.city!.slug}/${l.slug}/`)) || [];
  const tips = list.flatMap(publicTips), metro = METROS.find(m => m.slug === slug), items = metro ? GUIDES.filter(g => guideCityIndexable(g, metro, councils())) : [];
  return (
    <article>
      <Crumbs items={[[d.name, `/${slug}/`]]} />
      <h1>Rubbish tips in {d.name}: fees, hours and vouchers</h1>
      {items.length > 0 && <section><h2>Prices and rules by item</h2><ul className="grid gap-2 sm:grid-cols-2">{items.map(g => <li key={g.slug}><Link href={`/guides/${g.slug}/${slug}/`}>{g.short} in {d.name}</Link></li>)}</ul></section>}
      {list.length > 1 && <section>
        <h2>Compare councils</h2>
        <div className="card overflow-x-auto p-0"><table>
          <thead><tr><th scope="col">Council</th><th scope="col">General waste for residents</th><th scope="col">Voucher or free allowance</th></tr></thead>
          <tbody>{list.map(c => { const p = cheapest(c), v = c.facts.find(f => f.kind === 'voucher'); return <tr key={c.key}><td><Link href={councilPath(c)}>{c.name}</Link></td><td>{p ? <><strong>{money(p.amount!)}</strong> {p.unit}<span className="block text-sm text-muted">{p.text}</span></> : UNCHECKED}</td><td>{v ? v.text : 'None found on the pages we checked'}</td></tr>; })}</tbody>
        </table></div>
      </section>}
      {list.map(c => <section key={c.key}>
        <h2><Link href={councilPath(c)}>{c.name}</Link></h2>
        <ul className="grid gap-3 sm:grid-cols-2">{publicTips(c).map(f => { const h = factsFor(c, f).find(x => x.kind === 'hours'); return <li key={f.id} className="card"><Link href={f.path} className="font-semibold">{label(f)}</Link><p className="note">{f.nick && <>{f.name}<br /></>}{f.address}</p>{h && <p className="mt-1 text-sm">{h.text}</p>}</li>; })}</ul>
      </section>)}
      {unchecked.length > 0 && <section><h2>Listed, not yet checked</h2><ul className="grid gap-2 sm:grid-cols-2">{unchecked.map(l => <li key={l.slug}><Link href={`/${slug}/${l.slug}/`}>{l.name}</Link></li>)}</ul></section>}
      {!list.length && <p className="mt-4">{UNCHECKED}. We have not checked the tips in {d.name} yet.</p>}
      {tips.length > 0 && <JsonLd data={{ '@context': 'https://schema.org', '@type': 'ItemList', name: `${d.name} tips`, itemListElement: tips.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: label(f), url: SITE_URL + f.path })) }} />}
    </article>
  );
}
