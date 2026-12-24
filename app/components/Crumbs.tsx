import Link from 'next/link';
import { SITE_URL } from '../../lib/site';

export const JsonLd = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;

// items: [label, path]; the last one is the page itself.
export default function Crumbs({ items }: { items: [string, string][] }) {
  const all: [string, string][] = [['Home', '/'], ...items];
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
      {all.map(([label, href], i) => <span key={href}>{i > 0 && <span className="mx-1.5">›</span>}{i < all.length - 1 ? <Link href={href}>{label}</Link> : label}</span>)}
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: all.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE_URL + p })) }} />
    </nav>
  );
}
