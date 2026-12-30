import type { Metadata } from 'next';
import Link from 'next/link';
import Crumbs, { JsonLd } from './Crumbs';
import { FactList, PriceTable, Sources } from './Facts';
import { Council, Facility, Listing, City, councilPath, factsFor, guideLinks, label, metroOf, nearestTips, publicTips, tipIndexable, stateBySlug } from '../../lib/data';
import { weekFor } from '../../lib/schedule';
import { SITE_URL, UNCHECKED, longDate } from '../../lib/site';
import WeekTable from './WeekTable';

type P = { path: string; council?: Council; tip?: Facility; listing?: Listing; city?: City };
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const osm = (lat: number, lng: number) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;

// "Balcatta Tip (Recycling Centre)": the everyday name, then what is left of the official one.
const withOfficial = (f: Facility) => {
  if (!f.nick) return f.name;
  const place = f.nick.replace(/ Tip$/, ''), rest = f.name.replace(/\s*\(.*?\)/g, '').replace(place, '').replace(/^[\s,-]+|[\s,-]+$/g, '').replace(/\s{2,}/g, ' ');
  return rest ? `${f.nick} (${rest[0].toUpperCase()}${rest.slice(1)})` : f.nick;
};
export function tipMeta({ path, council, tip, listing }: P): Metadata {
  const name = tip?.name || listing!.name; const facts = council && tip ? factsFor(council, tip) : [];
  const has = (k: string) => facts.some(f => f.kind === k);
  const parts = [has('hours') && 'opening hours', has('price') && 'fees', has('voucher') && 'vouchers'].filter(Boolean) as string[];
  const what = parts.length ? parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts[0] : 'location';
  // The everyday name always stays. The official name goes first when a title would be cut off in results, then the site name.
  const long = tip ? withOfficial(tip) : name, short = tip?.nick || name;
  const text = tip?.status === 'closed' ? `${name} is closed` : [`${long}: ${what}`, `${long}: hours and fees`].find((t, i) => t.length <= 65 && (!i || (has('hours') && has('price')))) || `${tip?.nick ? short : name}: ${what}`;
  const title = text.length > 48 ? { absolute: text } : text;
  const lead = facts.find(f => f.kind === 'hours')?.text || facts.find(f => f.kind === 'price')?.text || `Location of ${name}.`;
  return { title, description: `${tip?.nick && !lead.includes(tip.nick) ? `${tip.nick}: ` : ''}${lead}${tip ? ` Checked ${longDate(tip.checked)}.` : ''}`.slice(0, 300), alternates: { canonical: path }, robots: council && tip && tipIndexable(council, tip) ? undefined : { index: false, follow: true } };
}

export default function TipView({ path, council, tip, listing, city }: P) {
  const name = tip ? label(tip) : listing!.name, address = tip?.address || listing?.address || '';
  const lat = tip?.lat ?? listing?.latitude, lng = tip?.lng ?? listing?.longitude;
  const facts = council && tip ? factsFor(council, tip) : [];
  const state = council && stateBySlug(council.state);
  const crumbs: [string, string][] = city ? [[city.name, `/${city.slug}/`], [name, path]] : [[state!.name, `/${state!.slug}/`], [council!.name, councilPath(council!)], [name, path]];
  const hours = facts.filter(f => f.kind === 'hours'), closed = tip?.status === 'closed', priv = tip?.status === 'not-public';
  const others = council && tip ? publicTips(council).filter(f => f.id !== tip.id) : [];
  const week = tip && !closed && !priv ? weekFor(facts) : undefined, near = tip ? nearestTips(tip) : [], guides = council && tip ? guideLinks(council, tip).slice(0, 8) : [], metro = council && metroOf(council);
  return (
    <article>
      <Crumbs items={crumbs} />
      <h1>{name}</h1>
      {tip?.nick && <p className="mt-2">{tip.dump && <>Also searched for as {tip.dump}. </>}Official name: {tip.name}</p>}
      <p className="mt-2 text-muted">{address}{tip?.operator && <> · Run by {tip.operator}</>}</p>
      {closed && <p className="card mt-4 border-l-4 border-l-red-700"><strong>This site is closed.</strong> {others.length > 0 && 'Other tips in the same council area are listed below.'}</p>}
      {tip?.status === 'temporarily-closed' && <p className="card mt-4 border-l-4 border-l-amber-600"><strong>This site is temporarily closed.</strong> Check with the operator before you go.</p>}
      {tip?.status === 'unclear' && <p className="card mt-4 border-l-4 border-l-amber-600"><strong>We could not confirm that this site takes the public.</strong> Check with the operator before you go.</p>}
      {priv && <p className="card mt-4 border-l-4 border-l-amber-600"><strong>This site is not open to the public.</strong></p>}
      {!closed && (
        <dl className="card mt-5 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-sm font-semibold text-muted">Opening hours</dt><dd className="mt-1 space-y-1">{week && council && <WeekTable week={week} state={council.state} />}{hours.length ? hours.map(h => <p key={h.id} className={week ? 'note' : undefined}>{h.text}</p>) : UNCHECKED}</dd></div>
          <div><dt className="text-sm font-semibold text-muted">Public holidays</dt><dd className="mt-1 space-y-1">{facts.filter(f => f.kind === 'holiday-hours').map(h => <p key={h.id}>{h.text}</p>)}{!facts.some(f => f.kind === 'holiday-hours') && UNCHECKED}</dd></div>
        </dl>
      )}
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        {tip?.officialUrl && <a href={tip.officialUrl} rel="noopener">Official page</a>}
        {lat && lng && <a href={osm(lat, lng)} rel="noopener">See it on OpenStreetMap</a>}
      </p>
      <FactList title="Vouchers and free allowance" facts={facts} kinds={['voucher']} />
      {!closed && <section><h2>Fees</h2>{facts.some(f => f.kind === 'price') ? <PriceTable facts={facts} /> : <p>{UNCHECKED}. We have not confirmed a price for this site.</p>}</section>}
      <FactList title="Free to drop off" facts={facts} kinds={['free-item']} />
      <FactList title="Who can use it" facts={facts} kinds={['resident-rule', 'payment']} />
      <FactList title="Accepted with conditions" facts={facts} kinds={['accepted']} />
      <FactList title="Not accepted" facts={facts} kinds={['refused']} />
      <FactList title="Tip shop" facts={facts} kinds={['tip-shop']} />
      <FactList title="Notices" facts={facts} kinds={['notice']} />
      {council && others.length > 0 && <section><h2>Other tips in this council area</h2><ul className="grid gap-2 sm:grid-cols-2">{others.map(o => <li key={o.id}><Link href={o.path}>{label(o)}</Link></li>)}</ul><p className="mt-4"><Link href={councilPath(council)}>Compare all {council.name} tips and fees</Link></p></section>}
      {near.length > 0 && <section><h2>Nearest tips to {name}</h2><ul className="grid gap-2 sm:grid-cols-2">{near.map(({ tip: o, km }) => <li key={o.path}><Link href={o.path}>{label(o)}</Link> <span className="note">about {Math.max(1, Math.round(km))} km</span></li>)}</ul><p className="note mt-2">Distances are in a straight line. The drive is longer. Some tips only take residents of their own council area.</p></section>}
      {(guides.length > 0 || metro) && <section><h2>Compare prices and rules</h2><ul className="grid gap-2 sm:grid-cols-2">{metro && <li><Link href={`/${metro.slug}/`}>All rubbish tips in {metro.name}</Link></li>}{guides.map(g => <li key={g.href}><Link href={g.href}>{g.text}</Link></li>)}</ul></section>}
      <Sources facts={facts} extra={tip ? [tip.sourceUrl] : []} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Place', name, ...(tip?.nick ? { alternateName: tip.name } : {}), url: SITE_URL + path, address, ...(week ? { openingHoursSpecification: week.flatMap((w, i) => (w || []).map(s => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i]}`, opens: hhmm(s[0]), closes: hhmm(s[1]) }))) } : {}), ...(lat && lng ? { geo: { '@type': 'GeoCoordinates', latitude: lat, longitude: lng } } : {}) }} />
    </article>
  );
}
