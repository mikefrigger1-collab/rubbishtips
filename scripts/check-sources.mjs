// Reopen every cited source and list facts whose quoted words are no longer there. Usage: node scripts/check-sources.mjs [--state act] [--out report.md]
// Web pages are matched on the stored quote. PDFs and images are matched on a fingerprint kept in data/source-state.json (written on first sight).
// It only reports. A person or a research run rereads the page before any fact changes.
import fs from 'fs';
import crypto from 'crypto';
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const STATE = 'data/source-state.json', load = () => fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE)) : {}, state = load();
const councils = fs.readdirSync('data/councils').filter(f => f.startsWith(arg('--state'))).map(f => JSON.parse(fs.readFileSync('data/councils/' + f)));
const edits = fs.existsSync('data/edits.json') ? JSON.parse(fs.readFileSync('data/edits.json')) : {};
// Facts dropped in edits.json are not shown on the site, so they are not checked.
const by = {}; for (const c of councils) for (const f of c.facts) if (!edits[c.key]?.drop?.includes(f.id)) (by[f.sourceUrl] ??= []).push({ c: c.name, ...f });
const ent = { amp: '&', nbsp: ' ', lt: '<', gt: '>', quot: '"', apos: "'", ndash: '-', mdash: '-', rsquo: "'", lsquo: "'" };
const norm = s => s.replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&([a-z]+);/gi, (m, e) => ent[e.toLowerCase()] ?? ' ').toLowerCase().replace(/\.(?!\d)/g, ' ').replace(/[^a-z0-9$.%]+/g, ' ').trim();
const text = h => norm(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '));
// Second try, for wording that is still there but split by formatting (3m<sup>3</sup>, <b>o</b>pen) or held in an encoded attribute. Spaces are ignored, and a number must not run on into more digits.
const decode = s => s.replace(/&(quot|lt|gt|amp|nbsp|apos|#39|#x27);/gi, (_, e) => ({ quot: '"', lt: '<', gt: '>', amp: '&', nbsp: ' ' })[e.toLowerCase()] ?? "'");
const squash = s => norm(s.replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, '').replace(/³|&sup3;|&#179;/g, '3').replace(/²|&sup2;|&#178;/g, '2').replace(/\s+/g, '')).replace(/ /g, '');
const loose = h => squash(decode(decode(h)).replace(/\\u003c/gi, '<').replace(/\\u003e/gi, '>').replace(/<(style)[\s\S]*?<\/\1>/gi, ' ').replace(/<\\?\/?[a-z][a-z0-9]*(\s[^<>]*)?\\?\/?>/gi, m => /[{,]\s*"/.test(m) ? m : ` ${m.match(/\salt="([^"]*)"/i)?.[1] ?? ''} `).replace(/\\[nrt"]/g, ' '));
const has = (t, q) => { for (let i = t.indexOf(q); i >= 0; i = t.indexOf(q, i + 1)) if (!(/\d$/.test(q) && /\d/.test(t[i + q.length] ?? '')) && !(/^\d/.test(q) && /\d/.test(t[i - 1] ?? ''))) return true; return false; };
// Quotes hold icon wording as [img Open] and a researcher's own notes as [list includes].
const parts = f => f.quote.replace(/\[img ([^\]]*)\]/g, '$1').split(/\.\.\.|…|\||\[[^\]]*\]/);
const gone = [], blocked = [], changed = []; let ok = 0;
const hosts = {}; for (const u of Object.keys(by)) (hosts[new URL(u).hostname] ??= []).push(u);
// A page that stalls halfway must not stop the whole run, so each read has its own hard limit.
const limit = p => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('stalled'), { name: 'Stalled' })), 30000); })]).finally(() => clearTimeout(t)); };
// One request at a time per council website, 15 websites at a time: more than that and connections start to fail. A failed connection gets one more try at the end.
const queue = Object.values(hosts), again = [];
const read = async (list, last) => { for (const u of list) {
  try {
    const r = await limit(fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RubbishTips source check)' }, signal: AbortSignal.timeout(25000) }));
    if (r.status === 404 || r.status === 410) { gone.push(...by[u].map(f => ({ ...f, why: `page returns ${r.status}` }))); continue; }
    if (!r.ok) { blocked.push(`${u} (${r.status})`); continue; }
    const buf = Buffer.from(await limit(r.arrayBuffer()));
    if (/pdf|^image\//.test(r.headers.get('content-type') || '') || buf.subarray(0, 4).toString() === '%PDF') { const h = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16); if (state[u] && state[u] !== h) changed.push(`${u} (${by[u].length} facts)`); else ok += by[u].length; state[u] ??= h; continue; }
    const raw = buf.toString('utf8'), t = text(raw) + ' ' + norm([...raw.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1].replace(/\\u003[ce]|\\[nrt"]/gi, ' ').replace(/<[^>]+>/g, ' ')).join(' ')), first = by[u].filter(f => !parts(f).map(norm).filter(x => x.length > 3).every(x => t.includes(x))), l = first.length ? loose(raw) : '', miss = first.filter(f => { const q = parts(f).map(squash).filter(x => x.length > 3); return !q.length || !q.every(x => has(l, x)); });
    if (miss.length === by[u].length && text(raw).length < 1500) blocked.push(`${u} (page is built in the browser)`); else { gone.push(...miss.map(f => ({ ...f, why: 'wording not found' }))); ok += by[u].length - miss.length; }
  } catch (e) { if (last) blocked.push(`${u} (${e.cause?.code || e.name})`); else again.push(u); }
  await new Promise(r => setTimeout(r, 400));
} };
const pool = (lists, last) => Promise.all(Array.from({ length: 15 }, async () => { while (lists.length) await read(lists.shift(), last); }));
await pool(queue, false);
const retry = {}; for (const u of again) (retry[new URL(u).hostname] ??= []).push(u);
await pool(Object.values(retry), true);
// Read the file again first: runs for other states may have added to it.
fs.writeFileSync(STATE, JSON.stringify(Object.fromEntries(Object.entries({ ...load(), ...Object.fromEntries(Object.entries(state).filter(([u]) => by[u])) }).sort()), null, 1) + '\n');
const out = [`Sources: ${Object.keys(by).length}. Facts still matching: ${ok}. Wording gone: ${gone.length}. PDFs or images changed: ${changed.length}. Could not read: ${blocked.length}.`, '', ...(gone.length ? ['## Reread these', ...gone.map(f => `- **${f.c}** ${f.id}: ${f.text} (${f.why}) ${f.sourceUrl}`), ''] : []), ...(changed.length ? ['## PDFs and images that changed', ...changed.map(x => `- ${x}`), ''] : []), ...(blocked.length ? ['## Could not be read automatically', ...blocked.map(x => `- ${x}`)] : [])].join('\n');
if (arg('--out')) fs.writeFileSync(arg('--out'), out.slice(0, 60000)); console.log(arg('--out') ? out.split('\n')[0] : out);
