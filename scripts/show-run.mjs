// Print a council research run in short form. Usage: node scripts/show-run.mjs <journal.jsonl> [council words]
import fs from 'fs';
const [, , file, want = ''] = process.argv;
for (const l of fs.readFileSync(file, 'utf8').trim().split('\n')) { const r = JSON.parse(l).result; if (!r) continue;
  if (r.facts) { const k = {}; r.facts.forEach(f => k[f.kind] = (k[f.kind] || 0) + 1); console.log('\nRESEARCH', r.council, r.facilities.length, 'facilities', r.facts.length, 'facts', JSON.stringify(k), 'conflicts', r.conflicts.length);
    if (want && r.council.toLowerCase().includes(want)) { r.facilities.forEach(f => console.log(' F', f.id, '<', f.existingSlug, '>', f.type, f.status, '|', f.address)); r.facts.forEach(f => console.log([f.id, f.kind, f.item, f.customer, f.load, f.amount, f.unit, f.feeYear, f.facilityIds.join('+').slice(0, 40), f.text.slice(0, 110)].join(' | '))); r.conflicts.forEach(c => console.log(' C', c.what, '::', c.details.slice(0, 350))); console.log(' GAPS', r.gaps.join(' ; ').slice(0, 900)); } }
  else if (r.verdicts) { const k = {}; r.verdicts.forEach(v => k[v.verdict] = (k[v.verdict] || 0) + 1); console.log('VERIFY', JSON.stringify(k), 'missed', r.missed.length); r.verdicts.filter(v => v.verdict !== 'confirmed').forEach(v => console.log('  ', v.id, v.verdict, '|', v.correction.slice(0, 160), '|', v.reason.slice(0, 200))); } }
