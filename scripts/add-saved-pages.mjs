// Turn a saved-pages run into data/manual/<council>.json. Only confirmed records get in; corrected ones are printed for a person to settle in data/corrections.json.
// Usage: node scripts/add-saved-pages.mjs <journal> <checked date>. Then run ingest-councils.mjs, which merges data/manual.
import fs from 'fs';
const [, , journal, checked] = process.argv, rows = fs.readFileSync(journal, 'utf8').trim().split('\n').map(JSON.parse), L = {}, got = {};
const E = JSON.parse(fs.readFileSync('data/edits.json')), C = JSON.parse(fs.readFileSync('data/corrections.json'));
rows.forEach(r => { if (r.label) { L[r.key] = r.label; L[r.agentId] = r.label; } });
rows.filter(r => r.result).forEach(r => { const s = (r.label || L[r.key] || L[r.agentId]).split(':')[0]; for (const c of r.result.councils) (got[c.key] ??= {})[s] = c; });
fs.mkdirSync('data/manual', { recursive: true });
for (const [k, { read, verify }] of Object.entries(got)) { if (!verify) { console.log(k, 'NOT CHECKED'); continue; }
  const v = Object.fromEntries(verify.verdicts.map(x => [x.id, x])), ok = id => v[id]?.verdict === 'confirmed', fix = C[k] || {}, held = [];
  const facts = read.facts.filter(f => { const y = (ok(f.id) || fix[f.id]) && fix[f.id] !== 'drop'; if (!y) held.push([f.id, f.text, v[f.id]]); return y; }).map(f => ({ ...f, ...(fix[f.id] || {}), checked, saved: true }));
  const facilities = read.facilities.filter(f => { const id = `facility:${f.id}`, y = ok(id) || fix[id]; if (!y) held.push([id, `${f.name}, ${f.address}, ${f.operator}, ${f.type}, ${f.status}`, v[id]]); return y; }).map(f => ({ ...f, ...(fix[`facility:${f.id}`] || {}) }));
  const supersedes = read.supersedes.map(s => s.id).filter(id => { const r = v[`supersedes:${id}`]; if (r?.verdict !== 'confirmed') held.push([`supersedes:${id}`, '', r]); return r?.verdict === 'confirmed'; });
  fs.writeFileSync(`data/manual/${k}.json`, JSON.stringify({ key: k, council: read.council, facilities, facts, supersedes }, null, 1) + '\n');
  console.log(`\n## ${k}: ${facilities.length} sites, ${facts.length} facts, replaces ${supersedes.length}`); console.log(`INTRO [${v.intro?.verdict || 'no verdict'}] ${read.intro}${v.intro?.verdict !== 'confirmed' ? ' >> ' + (v.intro?.correction || '') + ' ' + (v.intro?.reason || '') : ''}`);
  for (const [id, t, r] of held) console.log(`HELD ${id} | ${t} | ${r?.verdict || 'no verdict'} | ${r?.correction || ''} | ${(r?.reason || '').slice(0, 260)}`); for (const c of read.conflicts || []) console.log(`CONFLICT ${c.what}: ${c.details.slice(0, 260)}`); for (const m of verify.missed || []) console.log(`MISSED ${m.text}`);
}
