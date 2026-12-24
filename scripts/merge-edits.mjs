// Merge checked editor files into data/edits.json and data/corrections.json. Usage: node scripts/merge-edits.mjs <editor dir>. Run check-edits.mjs first.
import fs from 'fs';
const dir = process.argv[2], read = f => JSON.parse(fs.readFileSync(f, 'utf8')), E = read('data/edits.json'), C = read('data/corrections.json'), notes = [];
for (const f of fs.readdirSync(`${dir}/out`).filter(f => f.endsWith('.json'))) { const k = f.slice(0, -5), o = read(`${dir}/out/${f}`);
  E[k] = { ...(E[k]?.name ? { name: E[k].name } : {}), intro: o.intro, drop: o.drop || [], text: o.text || {} };
  const c = { ...(o.fix || {}), ...Object.fromEntries(Object.entries(o.fixSites || {}).map(([id, v]) => [`facility:${id}`, v])) }; if (Object.keys(c).length) C[k] = c;
  for (const n of o.notes || []) notes.push(`- ${k}: ${n}`); }
fs.writeFileSync('data/edits.json', JSON.stringify(E, null, 1) + '\n'); fs.writeFileSync('data/corrections.json', JSON.stringify(C, null, 1) + '\n');
fs.writeFileSync('research/editor-notes.md', '# Editor notes\n\n' + notes.join('\n') + '\n'); console.log(Object.keys(E).length, 'councils edited,', notes.length, 'notes');
