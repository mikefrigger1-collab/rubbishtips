import type { Metadata } from 'next';
import Link from 'next/link';
import Crumbs from '../components/Crumbs';

export const metadata: Metadata = { title: 'About RubbishTips', description: 'An independent directory of Australian tips with fees, hours and voucher rules read on council pages and dated.', alternates: { canonical: '/about/' } };

export default function About() {
  return (
    <div className="prose">
      <Crumbs items={[['About', '/about/']]} />
      <h1>About RubbishTips</h1>
      <p>RubbishTips answers three questions before you load the trailer: which tip can I use, what will it cost and is it open. Councils publish the answers, but they are spread across web pages, fee schedules and PDFs, and most fees change on 1 July.</p>
      <p>We read those pages, record the price with its source and the date, and put it on one page per tip. Our <Link href="/methodology/">checking method</Link> explains how, and the <Link href="/updates/">updates page</Link> lists what changed.</p>
      <h2>Who runs it</h2>
      <p>RubbishTips is independent. It is not a council, a tip operator or a rubbish removal company, and councils do not pay to be listed. The site is paid for by display advertising.</p>
    </div>
  );
}
