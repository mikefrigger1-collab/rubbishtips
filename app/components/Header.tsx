import Link from 'next/link';

const LINKS = [['/map/', 'Find a tip'], ['/guides/', 'Guides'], ['/about/', 'About']];

export default function Header() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon-80.png" alt="" width={40} height={40} />
          RubbishTips
        </Link>
        <nav aria-label="Main" className="flex gap-1">
          {LINKS.map(([href, label]) => <Link key={href} href={href} className="rounded-lg px-3 py-2 font-medium hover:bg-brand-50">{label}</Link>)}
        </nav>
      </div>
    </header>
  );
}
