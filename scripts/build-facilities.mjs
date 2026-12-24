// Merge open data into one candidate facility list. Run: node scripts/build-facilities.mjs
// Sources (not committed): ../raw-sources/ga.json (Geoscience Australia, CC BY 4.0), osm_*.json (OpenStreetMap, ODbL).
// Output is a lead list for council research, not checked facts.
import fs from 'fs';
const RAW = '../raw-sources/';
const km = (a, b) => { const t = Math.PI / 180, x = (b.lng - a.lng) * t * Math.cos((a.lat + b.lat) / 2 * t), y = (b.lat - a.lat) * t; return Math.hypot(x, y) * 6371; };
const title = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());
const ga = JSON.parse(fs.readFileSync(RAW + 'ga.json', 'utf8').replace(/^\uFEFF/, '')).features.filter(f => f.geometry).map(f => ({ ...Object.fromEntries(Object.entries(f.properties).map(([k, v]) => [k.toUpperCase(), v == null ? '' : String(v)])), lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }));
if (!ga.length) throw new Error('No features in ga.json');
const cand = ga.filter(x => /TRANSFER STATION|LANDFILL|MULTI-PURPOSE/.test(x.FACILITY_INFRASTRUCTURE_TYPE) && x.OPERATIONAL_STATUS === 'OPERATIONAL')
  .map(x => ({ src: 'ga', id: x.UNIQUE_RECORD_ID, name: title(x.FACILITY_NAME), kind: x.FACILITY_INFRASTRUCTURE_TYPE.toLowerCase(), owner: title(x.FACILITY_OWNER), address: title([x.ADDRESS, x.SUBURB].filter(Boolean).join(', ')), state: x.STATE, lat: x.lat, lng: x.lng }));
for (const f of ['osm_wts.json', 'osm_rc.json']) { let j; try { j = JSON.parse(fs.readFileSync(RAW + f)); } catch { console.log('skipped (not downloaded):', f); continue; }
  for (const e of j.elements) { const t = e.tags || {}, c = e.center || e; if (t.access === 'private' || t.disused) continue; cand.push({ src: 'osm', id: `${e.type}/${e.id}`, name: t.name || '', kind: t.amenity === 'recycling' ? 'recycling centre' : 'transfer station', owner: t.operator || '', address: '', state: '', lat: c.lat, lng: c.lon }); } }
const ok = cand.filter(c => c.lat && c.lng); const out = [];
for (const c of ok) { const m = out.find(o => Math.abs(o.lat - c.lat) < .01 && km(o, c) < .5); if (m) { m.members.push(`${c.src}:${c.id}`); if (!m.name) m.name = c.name; if (!m.kind.includes(c.kind)) m.kind += '; ' + c.kind; } else out.push({ ...c, members: [`${c.src}:${c.id}`] }); }
for (const o of out) if (!o.state) { let b, d = 1e9; for (const g of ok) if (g.state) { const k = km(o, g); if (k < d) { d = k; b = g; } } o.state = b.state; o.stateGuessed = true; }
const live = JSON.parse(fs.readFileSync('data/locations.json')).cities.flatMap(c => c.locations.map(l => ({ slug: `${c.slug}/${l.slug}`, lat: l.latitude, lng: l.longitude })));
for (const l of live) { const m = out.map(o => [km(o, l), o]).sort((a, b) => a[0] - b[0])[0]; if (m[0] < 1) (m[1].existing ??= []).push(l.slug); else l.none = m[0].toFixed(1); }
fs.mkdirSync('research', { recursive: true }); fs.writeFileSync('research/facilities.json', JSON.stringify(out.map(({ src, id, ...o }) => o), null, 0).replace(/\},\{/g, '},\n{'));
const by = {}; out.forEach(o => by[o.state] = (by[o.state] || 0) + 1);
console.log({ candidates: ok.length, noCoords: cand.length - ok.length, merged: out.length, both: out.filter(o => new Set(o.members.map(m => m[0])).size > 1).length, unnamed: out.filter(o => !o.name).length, by });
console.log('existing pages matched', live.filter(l => !l.none).length, 'of', live.length, '| not matched:', live.filter(l => l.none).map(l => `${l.slug} (${l.none} km)`).join('; '));
const own = {}; out.forEach(o => { const k = o.owner || '(none)'; own[k] = (own[k] || 0) + 1; }); console.log('owners', Object.keys(own).length, Object.entries(own).sort((a, b) => b[1] - a[1]).slice(0, 25).map(x => x.join(' ')).join('; '));
