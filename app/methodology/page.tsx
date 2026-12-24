import type { Metadata } from 'next';
import Crumbs from '../components/Crumbs';

export const metadata: Metadata = { title: 'How we check tip fees and hours', description: 'Where RubbishTips gets its fees, opening hours and voucher rules, how each one is checked and what happens when official pages disagree.', alternates: { canonical: '/methodology/' } };

export default function Methodology() {
  return (
    <div className="prose">
      <Crumbs items={[['How we check', '/methodology/']]} />
      <h1>How we check</h1>
      <h2>Fees, hours and rules</h2>
      <ul>
        <li>We use the council, the state government or the company that runs the tip. We do not copy other tip websites.</li>
        <li>Research is done with AI tools. One pass records each fact with the exact wording and page address. A second, separate pass reopens the page and rejects anything it does not state.</li>
        <li>Every fact shows the date it was checked. Fees also show the financial year they apply to.</li>
        <li>If we have not confirmed a fee, the page says &ldquo;check with the council&rdquo;. We do not estimate.</li>
      </ul>
      <h2>When official pages disagree</h2>
      <p>A council web page sometimes shows a different fee from its adopted schedule. We use the dated schedule for the financial year and note the difference. If neither is clearly the later one, we leave the fee out.</p>
      <h2>Locations</h2>
      <p>Locations come from Geoscience Australia, OpenStreetMap and council pages. Suburb and postcode centre points come from the Australian Bureau of Statistics (ABS), 2021, used under CC BY 4.0. Where we only know a tip’s suburb, distances are marked “about”. Some names, addresses and coordinates were found through Google Places. We never show Google ratings, reviews, photos, hours or phone numbers.</p>
      <h2>What search engines see</h2>
      <p>Every listed tip has a page. We ask search engines to index only the pages that carry checked local facts.</p>
    </div>
  );
}
