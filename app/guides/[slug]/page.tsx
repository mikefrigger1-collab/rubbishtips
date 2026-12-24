import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import GuideView from '../../components/GuideView';
import { councils } from '../../../lib/data';
import { GUIDES, guideIndexable } from '../../../lib/guides';
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(g => ({ slug: g.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params, g = GUIDES.find(x => x.slug === slug); if (!g) return {};
  return { title: g.title, description: g.description, alternates: { canonical: `/guides/${slug}/` }, robots: guideIndexable(g, councils()) ? undefined : { index: false, follow: true } };
}
export default async function Page({ params }: P) {
  const { slug } = await params, g = GUIDES.find(x => x.slug === slug); if (!g) notFound();
  return <GuideView g={g} />;
}
