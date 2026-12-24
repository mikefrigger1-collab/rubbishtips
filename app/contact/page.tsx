import type { Metadata } from 'next';
import Crumbs from '../components/Crumbs';
import { EMAIL } from '../../lib/site';

export const metadata: Metadata = { title: 'Contact and corrections', description: 'Report a wrong tip fee, changed opening hours or a missing tip.', alternates: { canonical: '/contact/' }, robots: EMAIL ? undefined : { index: false } };

export default function Contact() {
  return (
    <div className="prose">
      <Crumbs items={[['Contact', '/contact/']]} />
      <h1>Contact and corrections</h1>
      {EMAIL
        ? <p>Seen a wrong fee, changed hours or a missing tip? Email <a href={`mailto:${EMAIL}`}>{EMAIL}</a> with the tip name and a link to the council page if you have one.</p>
        : <p>Our contact address is being set up. For a question about a tip, its fees or a missed collection, contact the council that runs it. Each tip page links to the official page.</p>}
      <p>RubbishTips is not a council and cannot book collections, issue vouchers or take payments.</p>
    </div>
  );
}
