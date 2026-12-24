import type { Metadata } from 'next';
import Link from 'next/link';
import Crumbs from '../components/Crumbs';
import TipMap from '../components/TipMap';
import { cities } from '../../lib/data';
export const metadata: Metadata = { title: 'Find the nearest tip by suburb or postcode', description: 'Find the closest tip or transfer station to you, then check its fees and opening hours.', alternates: { canonical: '/map/' } };
export default function MapPage() { return <div><Crumbs items={[['Find a tip', '/map/']]} /><h1>Find the nearest tip</h1><p className="mt-3 max-w-prose">Search by suburb or postcode, or use your location. If you share your location, it stays in your browser.</p><TipMap /><h2>Or pick a city</h2><ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{cities().map(c => <li key={c.slug}><Link href={`/${c.slug}/`} className="card block no-underline">{c.name}</Link></li>)}</ul></div>; }
