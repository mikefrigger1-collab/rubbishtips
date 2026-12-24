// Pre-push checks against a running build. Usage: npx next start -p 3817, then node scripts/check-site.mjs [http://localhost:3817]
import fs from 'fs';
const base = process.argv[2] || 'http://localhost:3817', SITE = 'https://www.rubbishtips.com.au';
const errs = [], err = (k, m) => errs.push([k, m]);
const pool = async (list, fn, n = 16) => { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); };
// One slow request must not end the run: try three times, and only then fail.
const get = async (u, o) => { for (let t = 1; ; t++) try { const r = await fetch(base + u, { signal: AbortSignal.timeout(30000), ...o }), body = await r.text(); return { status: r.status, url: r.url, headers: r.headers, text: async () => body, json: async () => JSON.parse(body) }; } catch (e) { if (t === 3) throw new Error(`${u}: ${e.message}`); } };
if (!/RubbishTips/.test(await (await get('/')).text())) throw new Error(base + ' is not the RubbishTips site');
const redirects = JSON.parse(fs.readFileSync('data/redirects.json')), legacy = fs.readFileSync('data/legacy-urls.txt', 'utf8').trim().split(/\s+/).map(u => new URL(u).pathname);
const sm = [...(await (await get('/sitemap.xml')).text()).matchAll(/<loc>([^<]+)/g)].map(m => m[1].replace(SITE, ''));
if (sm.length < 10) err('sitemap', `only ${sm.length} URLs`);
const shared = JSON.parse(fs.readFileSync('data/shared-sites.json')); // these have no page of their own
const councils = fs.readdirSync('data/councils').map(f => JSON.parse(fs.readFileSync('data/councils/' + f)));
const all = new Set([...sm, ...legacy.filter(p => !redirects[p]), ...councils.flatMap(c => [`/${c.state}/${c.slug}/`, ...c.facilities.filter(f => !shared[`${c.key}/${f.id}`]).map(f => f.path)])]);
const COMP = /rubbishtipnearme|tipfees\.|recyclingnearyou|myrecyclingrun|maps\.google|google\.[a-z.]+\/maps|goo\.gl|skipbin|rubbishremoval|rubbish-removal|1300rubbish|pickuptoday|picup\.com/i;
const links = new Set(), titles = {}, seen = {}; let indexed = 0;
await pool(all, async p => {
  const r = await get(p, { redirect: 'manual' }); if (r.status !== 200) return err('status', `${p} ${r.status}`);
  const h = await r.text(), body = h.replace(/<script(?! type="application\/ld)[\s\S]*?<\/script>/g, ''), text = body.replace(/<[^>]+>/g, ' ');
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(h); if (!noindex) indexed++;
  if (sm.includes(p) === noindex) err('indexing', `${p} in sitemap: ${sm.includes(p)}, noindex: ${noindex}`);
  if (!h.includes(`rel="canonical" href="${SITE}${p}"`)) err('canonical', p);
  const t = (h.match(/<title>([^<]*)/) || [])[1]; if (!noindex) (titles[t] ??= []).push(p);
  if ((h.match(/<h1/g) || []).length !== 1) err('h1', p);
  if (/—/.test(text)) err('em dash', `${p}: ${text.match(/.{30}—.{20}/)?.[0]}`);
  if (/\b(today|currently)\b/i.test(text)) err('today/currently', `${p}: ${text.match(/.{40}\b(today|currently)\b.{20}/i)?.[0]}`);
  if (/href="tel:|\b(0[2378]\)? ?\d{4} ?\d{4}|1[38]00 ?\d{3} ?\d{3}|04\d\d ?\d{3} ?\d{3})\b/.test(text + body.match(/href="tel:/))) err('phone', `${p}: ${text.match(/.{20}\b(0[2378]\)? ?\d{4} ?\d{4}|1[38]00 ?\d{3} ?\d{3}|04\d\d ?\d{3} ?\d{3})/)?.[0]}`);
  if (/aggregateRating|"Review"/.test(h)) err('ratings', p);
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch { err('json-ld', p); }
  for (const [, u] of body.matchAll(/<a[^>]+href="([^"]+)"/g)) { const x = u.replace(/&amp;/g, '&'); if (/^http/.test(x)) { if (COMP.test(x)) err('competitor link', `${p} -> ${x}`); (seen[new URL(x).hostname] ??= p); } else if (x.startsWith('/')) links.add(x.split('#')[0]); }
});
for (const [t, ps] of Object.entries(titles)) if (ps.length > 1) err('duplicate title', `${t}: ${ps.join(' ')}`);
await pool([...links].filter(l => !all.has(l)), async l => { const r = await get(l, { redirect: 'manual' }); if (r.status !== 200) err('internal link', `${l} ${r.status}`); });
// Real old addresses end in a slash and must take one hop. Without the slash Next adds it first, so allow two.
await pool(Object.entries(redirects), async ([f, t]) => { const r = await get(f, { redirect: 'manual' }), loc = (r.headers.get('location') || '').replace(base, ''); if (r.status !== 308 || loc !== t) err('redirect', `${f} -> ${r.status} ${loc}, wanted ${t}`); const s = await get(f.replace(/\/$/, '')); if (s.status !== 200 || new URL(s.url).pathname !== t) err('redirect without slash', `${f} ends at ${s.url} ${s.status}`); });
for (const p of legacy.slice(1, 6)) { const r = await get(p.replace(/\/$/, ''), { redirect: 'manual' }); if (r.status !== 308 || !(r.headers.get('location') || '').endsWith(p)) err('add slash', `${p} ${r.status}`); }
for (const p of legacy) if (!redirects[p] && !all.has(p)) err('legacy', p);
if ((await get('/no-such-page/')).status !== 404) err('404', 'unknown page is not a 404');
for (const f of ['/ads.txt', '/robots.txt', '/llms.txt', '/map/points.json', '/places.txt']) if ((await get(f)).status !== 200) err('file', f);
console.log(`pages ${all.size}, indexable ${indexed}, sitemap ${sm.length}, redirects ${Object.keys(redirects).length}, legacy ${legacy.length}, external hosts ${Object.keys(seen).length}`);
console.log('hosts to eyeball:', Object.keys(seen).filter(h => !/\.gov\.au$|openstreetmap/.test(h)).join(', '));
const by = {}; errs.forEach(([k, m]) => (by[k] ??= []).push(m)); for (const k in by) { console.log(`\nFAIL ${k} (${by[k].length})`); by[k].slice(0, 12).forEach(m => console.log('  ', m)); }
console.log(errs.length ? `\n${errs.length} problems` : '\nAll checks passed'); process.exitCode = errs.length ? 1 : 0;
