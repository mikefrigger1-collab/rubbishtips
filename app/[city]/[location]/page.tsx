import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cities, councils, councilBySlug, stateBySlug, tipByPath } from '../../../lib/data';
import TipView, { tipMeta } from '../../components/TipView';
import CouncilView, { councilMeta } from '../../components/CouncilView';

type P = { params: Promise<{ city: string; location: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => [
  ...cities().flatMap(c => c.locations.map(l => ({ city: c.slug, location: l.slug }))),
  ...councils().map(c => ({ city: c.state, location: c.slug })),
];

// /{city}/{tip}/ are the original tip pages; /{state}/{council}/ are council pages.
function find(city: string, location: string) {
  if (stateBySlug(city)) return { council: councilBySlug(city, location) };
  const c = cities().find(x => x.slug === city), listing = c?.locations.find(l => l.slug === location), path = `/${city}/${location}/`;
  return listing ? { tip: { path, city: c, listing, ...tipByPath(path) } } : {};
}
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { city, location } = await params; const r = find(city, location);
  return r.council ? councilMeta(r.council) : r.tip ? tipMeta(r.tip) : {};
}
export default async function Page({ params }: P) {
  const { city, location } = await params; const r = find(city, location);
  if (r.council) return <CouncilView c={r.council} />;
  if (r.tip) return <TipView {...r.tip} />;
  notFound();
}
