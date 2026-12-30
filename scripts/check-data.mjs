// Data checks before a build: wording rules on every published fact, edits that point at nothing, sites listed under two councils.
import fs from 'fs';
const rd = f => JSON.parse(fs.readFileSync(f)), E = rd('data/edits.json'), H = rd('data/shared-sites.json'), cs = fs.readdirSync('data/councils').map(f => rd('data/councils/' + f)); let bad = 0, n = 0; const err = m => { bad++; console.log(m); };
const at = {}, paths = {}; const norm = a => { const m = a.toLowerCase().match(/(\d+[a-z]?(?:-\d+)?)\s+([a-z]+)/); return m ? m[0] : ''; };
for (const c of cs) { const e = E[c.key] || {}, ids = new Set(c.facts.map(f => f.id)); if (!E[c.key]?.intro) console.log('note: no intro', c.key);
  for (const id of [...(e.drop || []), ...Object.keys(e.text || {})]) if (!ids.has(id)) console.log('note: edit for unpublished fact', c.key, id);
  for (const f of c.facts) { if ((e.drop || []).includes(f.id)) continue; n++; const t = e.text?.[f.id] || f.text; if (/\b(today|currently|according to|web ?page|(page|brochure|flyer|website) (says|lists)|as printed|price list,? which|free drop off list)\b|[—–]/i.test(t)) err(`${c.key} ${f.id}: ${t}`); if (!/^https?:/.test(f.sourceUrl)) err(`${c.key} ${f.id}: no source`); }
  // A page with an hours box must say when the site opens, not only a last entry time.
  for (const t of c.facilities) { if (H[`${c.key}/${t.id}`] || /closed|not-public/.test(t.status)) continue; const h = c.facts.filter(f => f.kind === 'hours' && !(e.drop || []).includes(f.id) && f.facilityIds.includes(t.id)).map(f => e.text?.[f.id] || f.text); if (h.length && !h.some(x => /\d[^.]{0,12}( to | until | and )[^.]{0,6}(\d|noon|midday)|24 hours|7 days/i.test(x.replace(/(\d)\.(\d\d)/g, '$1:$2')))) err(`${c.key}/${t.id}: hours box without opening times: ${h.join(' / ')}`); }
  for (const t of c.facilities) { const k = `${c.key}/${t.id}`; if (H[k]) continue; if (paths[t.path]) err(`same address twice: ${k} and ${paths[t.path]}`); paths[t.path] = k; const a = norm(t.address); if (a) (at[a] ??= []).push(k); } }
for (const [a, l] of Object.entries(at)) if (new Set(l.map(x => x.split('/')[0])).size > 1) err(`possible duplicate site at ${a}: ${l.join(', ')}`);
for (const [a, b] of Object.entries(H)) for (const x of [a, b]) { const [k, id] = x.split('/'); if (!cs.find(c => c.key === k)?.facilities.some(f => f.id === id)) console.log('note: shared-sites names a site that is not published', x); }
// Everyday names and the homepage list must point at live pages, and one name must not mean two sites.
const NM = rd('data/everyday-names.json'), seenName = {}; for (const [p, v] of Object.entries(NM)) { if (!paths[p]) err(`everyday name for a page that does not exist: ${p}`); if (seenName[v.name]) err(`everyday name used twice: ${v.name}`); seenName[v.name] = p; }
for (const p of rd('data/popular-tips.json')) if (!paths[p]) err(`popular tip does not exist: ${p}`);
console.log(`${cs.length} councils, ${n} published facts, ${bad} problems`); process.exit(bad ? 1 : 0);
