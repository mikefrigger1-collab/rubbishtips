import type { Metadata } from 'next';
import Crumbs from '../components/Crumbs';
import { EMAIL } from '../../lib/site';
export const metadata: Metadata = { title: 'Privacy', description: 'What RubbishTips collects, which cookies Google Analytics and AdSense set, and how to opt out.', alternates: { canonical: '/privacy/' } };
export default function Privacy() {
  return (
    <div className="prose">
      <Crumbs items={[['Privacy', '/privacy/']]} />
      <h1>Privacy</h1><p className="note">Last updated 24 December 2026</p>
      <h2>What we collect</h2><p>There are no accounts, forms or newsletters on this site. If you email us, we use your message and address only to reply and correct the listing.</p>
      <h2>Your location</h2><p>If you choose &ldquo;Use my location&rdquo;, your browser sorts the tip list on your device. Your location is not sent to us. If you search from the homepage, the suburb or postcode you typed appears in the page address, so it can show up in our visit statistics. Opening the map loads images from OpenStreetMap, which sees your IP address.</p>
      <h2>Analytics</h2><p>Google Analytics uses cookies to count visits and show which pages are read. You can block it with <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener">Google&rsquo;s opt-out add-on</a>.</p>
      <h2>Advertising</h2><p>Google AdSense shows ads. Google and its partners use cookies to choose ads based on visits to this and other sites. You can turn off personalised ads in <a href="https://adssettings.google.com/" rel="noopener">Google Ads Settings</a>. Google explains <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">how it uses data from partner sites</a>.</p>
      <h2>Hosting</h2><p>The site is hosted by Vercel, which keeps short-term server logs that include IP addresses.</p>
      <h2>Questions</h2><p>{EMAIL ? <>Email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</> : 'See the contact page.'}</p>
    </div>
  );
}
