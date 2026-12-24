// Tell Bing and other IndexNow engines about pages changed since a date. Run after a deploy: node scripts/indexnow.mjs 2026-12-24 [--send]
// Without --send it only lists the pages. The key is public by design: search engines read it from /<key>.txt.
import fs from 'fs';
const HOST = 'www.rubbishtips.com.au', since = process.argv[2] || '';
if (!/^\d{4}-\d\d-\d\d$/.test(since)) throw new Error('First argument must be a date');
const key = fs.readdirSync('public').find(f => /^[0-9a-f]{32}\.txt$/.test(f))?.slice(0, 32); if (!key) throw new Error('No key file in public/');
const xml = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
const urls = [...xml.matchAll(/<url>[\s\S]*?<\/url>/g)].filter(m => (m[0].match(/<lastmod>(\d{4}-\d\d-\d\d)/)?.[1] || '') >= since).map(m => m[0].match(/<loc>([^<]+)/)[1]);
console.log(`${urls.length} pages changed since ${since}`); if (!process.argv.includes('--send')) { console.log(urls.join('\n')); process.exit(); }
if ((await (await fetch(`https://${HOST}/${key}.txt`)).text()).trim() !== key) throw new Error('Key file is not live yet');
const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ host: HOST, key, urlList: urls }) });
console.log('IndexNow answered', r.status); if (r.status > 202) process.exit(1);
