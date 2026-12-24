import type { Metadata } from 'next';
import Crumbs from '../components/Crumbs';
export const metadata: Metadata = { title: 'Terms of use', description: 'The terms for using RubbishTips, including how far you can rely on the fees and hours shown.', alternates: { canonical: '/terms/' } };
export default function Terms() {
  return (
    <div className="prose">
      <Crumbs items={[['Terms', '/terms/']]} />
      <h1>Terms of use</h1><p className="note">Last updated 24 December 2026</p>
      <h2>Fees and hours can change</h2><p>Each fact shows the date we read it and links to its source. Councils and operators can change fees, hours and rules at any time, and the price at the gate is the one that applies. Confirm with the tip if a wrong price or a wasted trip would matter to you.</p>
      <h2>Not a council service</h2><p>RubbishTips is independent and does not run any tip. Names of councils and operators are used only to identify them.</p>
      <h2>Using our information</h2><p>You can quote our figures if you link to the page they came from. Location data from Geoscience Australia and OpenStreetMap stays under the licences those sources set.</p>
      <h2>Liability</h2><p>We take care with the information but cannot promise it is free of errors. Nothing here limits rights you have under Australian Consumer Law.</p>
    </div>
  );
}
