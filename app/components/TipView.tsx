import type { Metadata } from 'next';
import Link from 'next/link';
import Crumbs, { JsonLd } from './Crumbs';
import { FactList, PriceTable, Sources } from './Facts';
import { Council, Facility, Listing, City, councilPath, factsFor, publicTips, tipIndexable, stateBySlug } from '../../lib/data';
import { SITE_URL, UNCHECKED, longDate } from '../../lib/site';

type P = { path: string; council?: Council; tip?: Facility; listing?: Listing; city?: City };
const osm = (lat: number, lng: number) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;

export function tipMeta({ path, council, tip, listing }: P): Metadata {
  const name = tip?.name || listing!.name; const facts = council && tip ? factsFor(council, tip) : [];
  const has = (k: string) => facts.some(f => f.kind === k);
  const parts = [has('price') && 'fees', has('hours') && 'opening hours', has('voucher') && 'vouchers'].filter(Boolean) as string[];
  const title = tip?.status === 'closed' ? `${name} is closed` : parts.length ? `${name}: ${parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts[0]}` : `${name}: location`;
  const lead = facts.find(f => f.kind === 'hours')?.text || facts.find(f => f.kind === 'price')?.text || `Location of ${name}.`;
  return { title, description: `${lead}${tip ? ` Checked ${longDate(tip.checked)}.` : ''}`.slice(0, 300), alternates: { canonical: path }, robots: council && tip && tipIndexable(council, tip) ? undefined : { index: false, follow: true } };
}

export default function TipView({ path, council, tip, listing, city }: P) {
  const name = tip?.name || listing!.name, address = tip?.address || listing?.address || '';
  const lat = tip?.lat ?? listing?.latitude, lng = tip?.lng ?? listing?.longitude;
  const facts = council && tip ? factsFor(council, tip) : [];
  const state = council && stateBySlug(council.state);
  const crumbs: [string, string][] = city ? [[city.name, `/${city.slug}/`], [name, path]] : [[state!.name, `/${state!.slug}/`], [council!.name, councilPath(council!)], [name, path]];
  const hours = facts.filter(f => f.kind === 'hours'), closed = tip?.status === 'closed', priv = tip?.status === 'not-public';
  const others = council && tip ? publicTips(council).filter(f => f.id !== tip.id) : [];
  return (
    <article>
      <Crumbs items={crumbs} />
      <h1>{name}</h1>
      <p className="mt-2 text-muted">{address}{tip?.operator && <> · Run by {tip.operator}</>}</p>
      {closed && <p className="card mt-4 border-l-4 border-l-red-700"><strong>This site is closed.</strong> {others.length > 0 && 'Other tips in the same council area are listed below.'}</p>}
      {tip?.status === 'temporarily-closed' && <p className="card mt-4 border-l-4 border-l-amber-600"><strong>This site is temporarily closed.</strong> Check with the operator before you go.</p>}
      {tip?.status === 'unclear' && <p className="card mt-4 border-l-4 border-l-amber-600"><strong>We could not confirm that this site takes the public.</strong> Check with the operator before you go.</p>}
      {priv && <p className="card mt-4 border-l-4 border-l-amber-600"><strong>This site is not open to the public.</strong></p>}
      {!closed && (
        <dl className="card mt-5 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-sm font-semibold text-muted">Opening hours</dt><dd className="mt-1 space-y-1">{hours.length ? hours.map(h => <p key={h.id}>{h.text}</p>) : UNCHECKED}</dd></div>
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
      {council && others.length > 0 && <section><h2>Other tips in this council area</h2><ul className="grid gap-2 sm:grid-cols-2">{others.map(o => <li key={o.id}><Link href={o.path}>{o.name}</Link></li>)}</ul><p className="mt-4"><Link href={councilPath(council)}>Compare all {council.name} tips and fees</Link></p></section>}
      <Sources facts={facts} extra={tip ? [tip.sourceUrl] : []} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Place', name, url: SITE_URL + path, address, ...(lat && lng ? { geo: { '@type': 'GeoCoordinates', latitude: lat, longitude: lng } } : {}) }} />
    </article>
  );
}
