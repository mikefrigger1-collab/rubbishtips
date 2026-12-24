import type { Metadata } from 'next';
import Crumbs from '../components/Crumbs';
import { UPDATES } from '../../data/updates';
import { longDate } from '../../lib/site';
export const metadata: Metadata = { title: 'Updates', description: 'What changed on RubbishTips and when: new councils checked, fees updated and tips closed.', alternates: { canonical: '/updates/' } };
export default function Updates() { return <div className="prose"><Crumbs items={[['Updates', '/updates/']]} /><h1>Updates</h1>{UPDATES.map(u => <section key={u.date + u.text}><h2>{longDate(u.date)}</h2><p>{u.text}</p></section>)}</div>; }
