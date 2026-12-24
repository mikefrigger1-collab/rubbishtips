// One file per council for the editor pass: accepted facts, facts held back with the checker's reason, conflicts. Usage: node scripts/editor-packs.mjs <out dir> <journal...>
import fs from 'fs';
const [, , out, ...files] = process.argv; fs.mkdirSync(out, { recursive: true });
const edits = JSON.parse(fs.readFileSync('data/edits.json')), fix = JSON.parse(fs.readFileSync('data/corrections.json')), res = {};
for (const file of files) { const rows = fs.readFileSync(file, 'utf8').trim().split('\n').map(JSON.parse), label = {};
  rows.forEach(r => { if (r.label) { label[r.key] = r.label; label[r.agentId] = r.label; } });
  rows.filter(r => r.result).forEach(r => { const [s, k] = (r.label || label[r.key] || label[r.agentId] || '').split(':'); if (k) (res[k] ??= {})[s] = r.result; }); }
const todo = [];
for (const [k, { research, verify }] of Object.entries(res)) { if (edits[k] || !verify) continue;
  const c = JSON.parse(fs.readFileSync(`data/councils/${k}.json`)), inn = new Set(c.facts.map(f => f.id)), inf = new Set(c.facilities.map(f => f.id)), v = Object.fromEntries(verify.verdicts.map(x => [x.id, x]));
  const slim = f => ({ id: f.id, kind: f.kind, sites: f.facilityIds, customer: f.customer, item: f.item, load: f.load, amount: f.amount, unit: f.unit, feeYear: f.feeYear, text: f.text, quote: f.quote, sourceUrl: f.sourceUrl });
  const pack = { key: k, name: research.council, sites: c.facilities.map(f => ({ id: f.id, name: f.name, address: f.address, type: f.type, status: f.status })), facts: c.facts.map(slim),
    heldFacts: research.facts.filter(f => !inn.has(f.id)).map(f => ({ ...slim(f), checker: v[f.id] })), heldSites: research.facilities.filter(f => !inf.has(f.id)).map(f => ({ id: f.id, name: f.name, address: f.address, operator: f.operator, status: f.status, existing: f.existingSlug, sourceUrl: f.sourceUrl, checker: v[`facility:${f.id}`] || v[f.id] })), conflicts: research.conflicts };
  fs.writeFileSync(`${out}/${k}.json`, JSON.stringify(pack, null, 1)); todo.push([k, pack.facts.length + pack.heldFacts.length, pack.heldFacts.length, pack.heldSites.length]); }
console.log(todo.map(t => t.join(' ')).join('\n')); console.log(todo.length, 'councils,', todo.reduce((a, t) => a + t[1], 0), 'facts');
