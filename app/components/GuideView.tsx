import Link from 'next/link';
import Crumbs from './Crumbs';
import { PriceTable, Sources } from './Facts';
import { Council, Fact, councilPath, councils, siteNote } from '../../lib/data';
import { Guide, METROS, guideCities, metroCouncils } from '../../lib/guides';
import { money } from '../../lib/format';
import { STATES } from '../../lib/site';
type Metro = (typeof METROS)[number];
type Row = { c: Council; facts: Fact[] };
export const guideRows = (g: Guide, m?: Metro): Row[] => (m ? metroCouncils(m, councils()) : councils()).map(c => ({ c, facts: g.pick(c) })).filter(r => r.facts.length).sort((a, b) => a.c.name.localeCompare(b.c.name));

// One or two sentences worked out from the checked facts, so every page says something only its own data supports.
export function guideSummary(g: Guide, rows: Row[], place?: string) {
  const out = [`${rows.length} council areas${place ? ` in ${place}` : ''} have checked entries: ${place || rows.length < 9 ? rows.map(r => r.c.name).join(', ') : `from ${rows[0].c.name} to ${rows.at(-1)!.c.name}`}.`];
  if (g.range) {
    const p = rows.flatMap(r => r.facts.filter(f => f.kind === 'price' && f.amount && f.customer !== 'non-resident' && g.range!.includes(f.itemKey) && /^(each|per (item|mattress|tyre))$/.test(f.unit)).map(f => ({ n: f.amount!, c: r.c.name }))).sort((a, b) => a.n - b.n);
    if (p.length > 2 && p[0].n < p.at(-1)!.n) out.unshift(`Listed prices per item run from ${money(p[0].n)} (${p[0].c}) to ${money(p.at(-1)!.n)} (${p.at(-1)!.c}).`);
  }
  return out.join(' ');
}
export default function GuideView({ g, m }: { g: Guide; m?: Metro }) {
  const rows = guideRows(g, m), path = `/guides/${g.slug}/`, title = m ? `${g.short} in ${m.name}` : g.title, near = guideCities(g, councils()).filter(x => x.slug !== m?.slug);
  const block = ({ c, facts }: Row) => { const list = facts.filter(f => f.kind !== 'price'); return <section key={c.key}>
    <h3><Link href={councilPath(c)}>{c.name}</Link></h3>
    {list.length > 0 && <ul className="card mb-3 list-disc space-y-2 pl-9">{list.map(f => <li key={f.id}>{f.text}{siteNote(c, f) && <span className="note block">{siteNote(c, f)}</span>}</li>)}</ul>}
    <PriceTable facts={facts} site={f => siteNote(c, f)} />
  </section>; };
  return (
    <article>
      <Crumbs items={m ? [['Guides', '/guides/'], [g.short!, path], [m.name, `${path}${m.slug}/`]] : [['Guides', '/guides/'], [g.short || g.title, path]]} />
      <h1>{title}</h1>
      <p className="mt-3 max-w-prose text-lg leading-relaxed">{!m && `${g.intro} `}{guideSummary(g, rows, m?.name)}</p>
      {near.length > 0 && <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1"><span className="font-medium">{m ? 'Other cities:' : 'By city:'}</span>{near.map(x => <Link key={x.slug} href={`${path}${x.slug}/`}>{x.name}</Link>)}{m && <Link href={path}>All of Australia</Link>}</p>}
      {m ? <><h2>Compare councils</h2>{rows.map(block)}</> : STATES.filter(s => rows.some(r => r.c.state === s.slug)).map(s => <section key={s.slug}><h2>{s.name}</h2>{rows.filter(r => r.c.state === s.slug).map(block)}</section>)}
      <Sources facts={rows.flatMap(r => r.facts)} />
    </article>
  );
}
