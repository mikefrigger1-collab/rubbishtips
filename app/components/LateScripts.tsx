'use client';
import { useEffect } from 'react';
import { ADSENSE_CLIENT, GA_ID, SITE_URL } from '../../lib/site';

const add = (src: string, crossOrigin = false) => {
  const s = document.createElement('script');
  s.src = src; s.async = true; if (crossOrigin) s.crossOrigin = 'anonymous';
  document.head.appendChild(s);
};

// Analytics and ads start on the first interaction, or 4 seconds after load, so they never delay the page itself.
export default function LateScripts() {
  useEffect(() => {
    // Live site only: local and preview visits must not reach Analytics or AdSense.
    if (window.location.hostname !== new URL(SITE_URL).hostname) return;
    let done = false;
    const events = ['scroll', 'pointerdown', 'keydown'];
    const start = () => {
      if (done) return;
      done = true;
      events.forEach(e => window.removeEventListener(e, start));
      const w = window as unknown as { dataLayer: unknown[]; gtag: (...a: unknown[]) => void };
      w.dataLayer = w.dataLayer || [];
      // Google's tag only reads a real arguments object, not a rest array.
      // eslint-disable-next-line prefer-rest-params
      w.gtag = function () { w.dataLayer.push(arguments); };
      w.gtag('js', new Date());
      w.gtag('config', GA_ID);
      add(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
      add(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`, true);
    };
    events.forEach(e => window.addEventListener(e, start, { passive: true }));
    const t = setTimeout(start, 4000);
    return () => { clearTimeout(t); events.forEach(e => window.removeEventListener(e, start)); };
  }, []);
  return null;
}
