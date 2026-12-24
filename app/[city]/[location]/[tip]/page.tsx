import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { councils, tipByPath } from '../../../../lib/data';
import TipView, { tipMeta } from '../../../components/TipView';

type P = { params: Promise<{ city: string; location: string; tip: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => councils().flatMap(c => c.facilities.filter(f => !f.shared).map(f => f.path.split('/').filter(Boolean)).filter(p => p.length === 3).map(([city, location, tip]) => ({ city, location, tip })));
const find = async (params: P['params']) => { const p = await params, path = `/${p.city}/${p.location}/${p.tip}/`, hit = tipByPath(path); return hit && { path, ...hit }; };
export async function generateMetadata({ params }: P): Promise<Metadata> { const t = await find(params); return t ? tipMeta(t) : {}; }
export default async function Page({ params }: P) { const t = await find(params); if (!t) notFound(); return <TipView {...t} />; }
