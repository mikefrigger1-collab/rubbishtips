import type { Metadata, Viewport } from 'next';
import './globals.css';
import Header from './components/Header';
import Footer from './components/Footer';
import LateScripts from './components/LateScripts';
import { SITE_URL, SITE_NAME } from '../lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Rubbish tips in Australia: fees, hours and vouchers', template: `%s | ${SITE_NAME}` },
  openGraph: { type: 'website', locale: 'en_AU', siteName: SITE_NAME, images: ['/rubbish-tips-logo.png'] },
  icons: { icon: '/rubbish-tips-icon.png', apple: '/rubbish-tips-icon.png' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b7a55' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:p-3">Skip to content</a>
        <Header />
        <main id="main" className="mx-auto max-w-5xl px-4 py-6">{children}</main>
        <Footer />
        <LateScripts />
      </body>
    </html>
  );
}
