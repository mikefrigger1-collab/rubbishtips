import Link from 'next/link';

const CITIES = ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide', 'Hobart', 'Canberra', 'Darwin'];
const ABOUT = [['/about/', 'About'], ['/methodology/', 'How we check'], ['/updates/', 'Updates'], ['/contact/', 'Contact'], ['/privacy/', 'Privacy'], ['/terms/', 'Terms']];
const cls = 'block py-1 hover:underline';

export default function Footer() {
  return (
    <footer className="mt-16 bg-ink text-sm text-slate-200">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:grid-cols-3">
        <p className="leading-relaxed">Tip fees, opening hours and voucher rules, read on council and operator pages. Each checked fact shows its source and the date.</p>
        <nav aria-label="Cities" className="columns-2">{CITIES.map(c => <Link key={c} href={`/${c.toLowerCase()}/`} className={cls}>{c}</Link>)}</nav>
        <nav aria-label="About" className="columns-2">{ABOUT.map(([h, l]) => <Link key={h} href={h} className={cls}>{l}</Link>)}</nav>
      </div>
      <p className="mx-auto max-w-5xl border-t border-white/15 px-4 py-5 text-xs text-slate-300">
        Facility locations: Geoscience Australia Waste Management Facilities (CC BY 4.0) and <a className="underline" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>. Fees and hours change, so confirm with the tip before a long drive.
      </p>
    </footer>
  );
}
