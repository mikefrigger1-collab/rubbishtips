// Reopen every cited source and list facts whose quoted words are no longer there. Usage: node scripts/check-sources.mjs [--state act] [--out report.md]
// Web pages are matched on the stored quote. PDFs are matched on a fingerprint kept in data/source-state.json (written on first sight).
// It only reports. A person or a research run rereads the page before any fact changes.
import fs from 'fs';
import crypto from 'crypto';
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const STATE = 'data/source-state.json', load = () => fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE)) : {}, state = load();
const councils = fs.readdirSync('data/councils').filter(f => f.startsWith(arg('--state'))).map(f => JSON.parse(fs.readFileSync('data/councils/' + f)));
const by = {}; for (const c of councils) for (const f of c.facts) (by[f.sourceUrl] ??= []).push({ c: c.name, ...f });
const ent = { amp: '&', nbsp: ' ', lt: '<', gt: '>', quot: '"', apos: "'", ndash: '-', mdash: '-', rsquo: "'", lsquo: "'" };
const norm = s => s.replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&([a-z]+);/gi, (m, e) => ent[e.toLowerCase()] ?? ' ').toLowerCase().replace(/\.(?!\d)/g, ' ').replace(/[^a-z0-9$.%]+/g, ' ').trim();
const text = h => norm(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '));
const gone = [], blocked = [], changed = []; let ok = 0;
const hosts = {}; for (const u of Object.keys(by)) (hosts[new URL(u).hostname] ??= []).push(u);
// One request at a time per council website, many websites at once.
await Promise.all(Object.values(hosts).map(async list => { for (const u of list) {
  try {
    const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RubbishTips source check)' }, signal: AbortSignal.timeout(25000) });
    if (r.status === 404 || r.status === 410) { gone.push(...by[u].map(f => ({ ...f, why: `page returns ${r.status}` }))); continue; }
    if (!r.ok) { blocked.push(`${u} (${r.status})`); continue; }
    const buf = Buffer.from(await r.arrayBuffer());
    if (/pdf/.test(r.headers.get('content-type') || '') || buf.subarray(0, 4).toString() === '%PDF') { const h = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16); if (state[u] && state[u] !== h) changed.push(`${u} (${by[u].length} facts)`); else ok += by[u].length; state[u] ??= h; continue; }
    const raw = buf.toString('utf8'), t = text(raw) + ' ' + norm([...raw.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1].replace(/\\u003[ce]|\\[nrt"]/gi, ' ').replace(/<[^>]+>/g, ' ')).join(' ')), miss = by[u].filter(f => !f.quote.split(/\.\.\.|…|\|/).map(norm).filter(x => x.length > 3).every(x => t.includes(x)));
    if (miss.length === by[u].length && text(raw).length < 1500) blocked.push(`${u} (page is built in the browser)`); else { gone.push(...miss.map(f => ({ ...f, why: 'wording not found' }))); ok += by[u].length - miss.length; }
  } catch (e) { blocked.push(`${u} (${e.name})`); }
  await new Promise(r => setTimeout(r, 400));
} }));
// Read the file again first: runs for other states may have added to it.
fs.writeFileSync(STATE, JSON.stringify(Object.fromEntries(Object.entries({ ...load(), ...Object.fromEntries(Object.entries(state).filter(([u]) => by[u])) }).sort()), null, 1) + '\n');
const out = [`Sources: ${Object.keys(by).length}. Facts still matching: ${ok}. Wording gone: ${gone.length}. PDFs changed: ${changed.length}. Could not read: ${blocked.length}.`, '', ...(gone.length ? ['## Reread these', ...gone.map(f => `- **${f.c}** ${f.id}: ${f.text} (${f.why}) ${f.sourceUrl}`), ''] : []), ...(changed.length ? ['## PDFs that changed', ...changed.map(x => `- ${x}`), ''] : []), ...(blocked.length ? ['## Could not be read automatically', ...blocked.map(x => `- ${x}`)] : [])].join('\n');
if (arg('--out')) fs.writeFileSync(arg('--out'), out.slice(0, 60000)); console.log(arg('--out') ? out.split('\n')[0] : out);
