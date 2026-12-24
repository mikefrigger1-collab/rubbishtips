import type { NextConfig } from 'next';
import redirects from './data/redirects.json';

const config: NextConfig = {
  trailingSlash: true,
  // scripts/build-check.sh runs tsc and eslint next to the build instead of after it. Vercel still runs both inside the build.
  typescript: { ignoreBuildErrors: process.env.SPLIT_CHECKS === '1' },
  eslint: { ignoreDuringBuilds: process.env.SPLIT_CHECKS === '1' },
  // Old WordPress addresses that were returning 404. Existing live URLs never change.
  async redirects() {
    return Object.entries(redirects).map(([source, destination]) => ({ source: source.replace(/\/$/, '') + '{/}?', destination, permanent: true }));
  },
};
export default config;
