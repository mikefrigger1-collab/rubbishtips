import type { Metadata } from 'next';
import Link from 'next/link';
import Crumbs from '../components/Crumbs';
import { GUIDES } from '../../lib/guides';
export const metadata: Metadata = { title: 'Tip guides: prices and rules for each item, by council', description: 'Compare councils on vouchers, mattresses, tyres, fridges, e-waste, asbestos, trailer loads, tip shops and public holiday opening.', alternates: { canonical: '/guides/' } };
export default function Guides() {
  return <div><Crumbs items={[['Guides', '/guides/']]} /><h1>Guides</h1><ul className="mt-6 grid gap-3 sm:grid-cols-2">{GUIDES.map(g => <li key={g.slug} className="card"><Link href={`/guides/${g.slug}/`} className="text-lg font-semibold">{g.title}</Link><p className="note mt-1">{g.description}</p></li>)}</ul></div>;
}
