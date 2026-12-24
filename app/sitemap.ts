import type { MetadataRoute } from 'next';
import { indexablePages } from '../lib/data';
import { SITE_URL } from '../lib/site';
export default function sitemap(): MetadataRoute.Sitemap { return indexablePages().map(p => ({ url: SITE_URL + p.path, ...(p.lastmod ? { lastModified: p.lastmod } : {}) })); }
