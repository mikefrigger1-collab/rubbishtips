// Turn a research run into data/councils/<key>.json. Usage: node scripts/ingest-councils.mjs <checked date> <journal.jsonl> [more journals]
// Only facts the second agent CONFIRMED get in. Corrected facts get in only through data/corrections.json, written by hand
// after reading the source. Everything else is held back and counted here.
import fs from 'fs';
const [, , checked, ...files] = process.argv;
if (!/^\d{4}-\d\d-\d\d$/.test(checked || '')) throw new Error('First argument must be the check date');
const read = (f, d) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d;
const corrections = read('data/corrections.json', {});
const cities = read('data/locations.json').cities;
const bySlug = Object.fromEntries(cities.flatMap(c => c.locations.map(l => [l.slug, { city: c.slug, lat: l.latitude, lng: l.longitude }])));
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ITEM = [['mattress', /mattress/], ['tyre-car', /tyre/], ['fridge', /fridge|air condition|degas/], ['asbestos', /asbestos/], ['green-waste', /green waste|garden organic|vegetation/], ['concrete-bricks', /concrete|brick/], ['soil', /soil|clean fill/], ['gas-bottle', /gas (bottle|cylinder)/], ['e-waste', /e-waste|electronic/], ['general-waste', /general waste|domestic waste|household waste/]];
const LOAD = [['minimum', /minimum/], ['ute-van-trailer', /(ute|van).*(&|and|with|\+).*trailer/], ['car-trailer', /car.*(&|and|with|\+).*trailer/], ['weight', /tonne|kg/], ['ute-van', /\bute|\bvan\b/], ['car', /\bcars?\b|sedan|station wagon/], ['trailer', /trailer/]];
const key = (map, s, d) => (map.find(([, r]) => r.test(s.toLowerCase())) || [d])[0];
fs.mkdirSync('data/councils', { recursive: true });
let bad = 0;
for (const file of files) {
  const rows = fs.readFileSync(file, 'utf8').trim().split('\n').map(JSON.parse);
  const label = {}; rows.forEach(r => { if (r.label && r.key) label[r.key] = r.label; if (r.label && r.agentId) label[r.agentId] = r.label; });
  const got = {}; rows.filter(r => r.result).forEach(r => { const [stage, k] = (r.label || label[r.key] || label[r.agentId] || '').split(':'); if (k) (got[k] ??= {})[stage] = r.result; });
  for (const [k, { research, verify }] of Object.entries(got)) {
    if (!research) continue;
    if (!verify) { console.log(`${k}: not checked yet, skipped`); continue; }
    const v = Object.fromEntries(verify.verdicts.map(x => [x.id, x])), fix = corrections[k] || {};
    const facts = [], held = [];
    for (const f of research.facts) {
      const ok = v[f.id]?.verdict === 'confirmed' || fix[f.id];
      if (!ok || fix[f.id] === 'drop') { held.push(`${f.id} ${v[f.id]?.verdict || 'no verdict'}`); continue; }
      const text = `${f.item} ${f.load}`;
      facts.push({ ...f, itemKey: f.itemKey || key(ITEM, f.item, f.item ? 'other' : 'none'), loadKey: f.loadKey || key(LOAD, `${f.load} ${f.item}`, /each/.test(f.unit) ? 'each' : 'other'), ...(/(ex|excluding|excl\.?|plus|before) GST/i.test(`${f.text} ${f.unit}`) ? { exGst: true, ...(f.kind === 'price' && f.amount === null && f.text.split('$').length === 2 ? { amount: Number(f.text.match(/\$([\d,]+(\.\d+)?)/)[1].replace(/,/g, '')) } : {}) } : {}), ...(fix[f.id] || {}), checked });
    }
    const facilities = research.facilities.filter(f => { const o = (v[`facility:${f.id}`]?.verdict || v[f.id]?.verdict) === 'confirmed' || (fix[`facility:${f.id}`] && fix[`facility:${f.id}`] !== 'drop'); if (!o) held.push(`facility:${f.id} ${v[`facility:${f.id}`]?.verdict || 'no verdict'}`); return o; }).map(f => {
      const e = f.existingSlug && bySlug[f.existingSlug]; const [state, ...rest] = k.split('-');
      if (f.existingSlug && !e) { bad++; console.log(`${k}: unknown existing slug ${f.existingSlug}`); }
      return { ...f, address: f.address.replace(/\s*\((no street address|street address not|postcode as|operator page)[^)]*\)/, ''), ...(fix[`facility:${f.id}`] || {}), checked, path: e ? `/${e.city}/${f.existingSlug}/` : `/${state}/${rest.join('-')}/${slug(f.id)}/`, ...(e ? { lat: e.lat, lng: e.lng } : {}) };
    });
    // A fact about a site that was not confirmed goes out with it.
    const known = new Set(facilities.map(f => f.id));
    for (let i = facts.length - 1; i >= 0; i--) { const ids = facts[i].facilityIds; facts[i].facilityIds = ids.filter(x => known.has(x)); if (ids.length && !facts[i].facilityIds.length) { held.push(`${facts[i].id} site not confirmed`); facts.splice(i, 1); } }
    const [state, ...rest] = k.split('-');
    fs.writeFileSync(`data/councils/${k}.json`, JSON.stringify({ key: k, name: research.council, state, slug: rest.join('-'), checked, facilities, facts, conflicts: research.conflicts, gaps: research.gaps }, null, 1) + '\n');
    console.log(`${k}: ${facilities.length} facilities, ${facts.length} facts in, held: ${held.join(', ') || 'none'}`);
  }
}
// Pages a person saved from a browser because the site refuses scripts (data/manual). They add to or replace what the agents read.
const path0 = 'data/manual';
for (const file of fs.existsSync(path0) ? fs.readdirSync(path0) : []) {
  const m = read(`${path0}/${file}`), k = m.key, [state, ...rest] = k.split('-');
  const c = read(`data/councils/${k}.json`, { key: k, name: m.council, state, slug: rest.join('-'), checked, facilities: [], facts: [], conflicts: [], gaps: [] });
  for (const f of m.facilities) {
    const old = c.facilities.find(x => x.id === f.id), e = f.existingSlug && bySlug[f.existingSlug];
    if (f.existingSlug && !e) { bad++; console.log(`${k}: unknown existing slug ${f.existingSlug}`); }
    const n = { ...(old || {}), ...f, checked, path: old?.path || (e ? `/${e.city}/${f.existingSlug}/` : `/${state}/${rest.join('-')}/${slug(f.id)}/`), ...(e ? { lat: e.lat, lng: e.lng } : {}) };
    if (old) c.facilities[c.facilities.indexOf(old)] = n; else c.facilities.push(n);
  }
  const known = new Set(c.facilities.map(f => f.id));
  c.facts = [...c.facts.filter(f => !m.supersedes.includes(f.id) && !m.facts.some(x => x.id === f.id)), ...m.facts.filter(f => !f.facilityIds.length || f.facilityIds.some(x => known.has(x)))];
  fs.writeFileSync(`data/councils/${k}.json`, JSON.stringify(c, null, 1) + '\n');
  console.log(`${k}: saved pages merged, ${c.facilities.length} facilities, ${c.facts.length} facts in`);
}
if (bad) process.exitCode = 1;
