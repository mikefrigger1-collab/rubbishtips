import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import GuideView, { guideRows, guideSummary } from '../../../components/GuideView';
import { councils } from '../../../../lib/data';
import { GUIDES, METROS, guideCities } from '../../../../lib/guides';
type P = { params: Promise<{ slug: string; city: string }> };
export const dynamicParams = false;
// Only cities with at least three checked councils get a page.
export const generateStaticParams = () => GUIDES.flatMap(g => guideCities(g, councils()).map(m => ({ slug: g.slug, city: m.slug })));
const find = async (params: P['params']) => { const { slug, city } = await params; return { g: GUIDES.find(x => x.slug === slug), m: METROS.find(x => x.slug === city) }; };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { g, m } = await find(params); if (!g || !m) return {};
  return { title: `${g.short} in ${m.name}, by council`, description: guideSummary(g, guideRows(g, m), m.name).slice(0, 300), alternates: { canonical: `/guides/${g.slug}/${m.slug}/` } };
}
export default async function Page({ params }: P) {
  const { g, m } = await find(params); if (!g || !m) notFound();
  return <GuideView g={g} m={m} />;
}
