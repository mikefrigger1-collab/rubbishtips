// Suburb and postcode search list (public/places.txt) and a position for every checked tip (data/coords.json).
// Centre points: ABS suburbs and postal areas 2021, CC BY 4.0, saved in research/. A tip gets its own point from open data when the name or street matches, otherwise its suburb's centre, marked approximate.
import fs from 'fs';
const R = f => JSON.parse(fs.readFileSync(f)), ST = ['', 'NSW', 'VIC', 'QLD', 'SA', 'WA', 'TAS', 'NT', 'ACT', ''];
const clean = s => s.replace(/\s*\([^)]*\)\s*$/, ''), n4 = x => +x.toFixed(4);
const sub = R('research/abs-suburbs-2021.json').filter(r => r.x && ST[r.sal_code_2021[0]]).map(r => ({ name: clean(r.sal_name_2021), st: ST[r.sal_code_2021[0]], full: r.sal_name_2021, lat: n4(r.y), lng: n4(r.x) }));
const poa = R('research/abs-postcodes-2021.json').filter(r => r.x && /^\d{4}$/.test(r.poa_code_2021)).map(r => ({ name: r.poa_code_2021, st: '', lat: n4(r.y), lng: n4(r.x) }));
const dup = {}; sub.forEach(s => { const k = s.name + s.st; dup[k] = (dup[k] || 0) + 1; });
const label = s => dup[s.name + s.st] > 1 ? s.full.replace(/\s*-?\s*(NSW|Vic\.|Qld|SA|WA|Tas\.|NT|ACT)\)/, ')').replace(/\(\)/, '').trim() : s.name;
fs.writeFileSync('public/places.txt', [...sub, ...poa].map(s => [s.st ? label(s) : s.name, s.st, s.lat, s.lng].join('|')).sort().join('\n') + '\n');
const F = R('research/facilities.json'), L = (Array.isArray(F) ? F : F.facilities).filter(f => f.lat);
const stop = /\b(waste|transfer|station|resource|recovery|centre|center|facility|management|recycling|landfill|tip|community|council|city|the|and|of|depot|park|drop|off|rubbish|refuse|disposal|site|organics|green|cleanaway|bingo|veolia|suez|remondis|benedict|visy|brajkovich|north|south|east|west|heights|creek|public|shop|solid)\b/g;
const words = s => new Set((s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(stop, ' ').split(/\s+/).filter(w => w.length > 2)), km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 111 * Math.cos(a.lat * Math.PI / 180));
const street = s => ((s || '').toLowerCase().match(/([a-z' ]+?) (road|rd|street|st|avenue|ave|drive|dr|lane|highway|hwy|way|place|court|crescent|boulevard|parade)\b/) || [])[1]?.trim().split(' ').slice(-2).join(' ');
const out = {}, none = []; let exact = 0;
for (const file of fs.readdirSync('data/councils')) { const c = R('data/councils/' + file), st = c.state.toUpperCase();
  for (const f of c.facilities) { if (f.lat) continue;
    const a = f.address.replace(/\([^)]*\)/g, '').replace(/\b(NSW|VIC|QLD|SA|WA|TAS|NT|ACT|Victoria|Queensland|Tasmania|New South Wales|South Australia|Western Australia|Northern Territory)\b|\d{4}\s*$/gi, ' ').replace(/[\s,]+$/, ''), pc = (f.address.match(/\b(\d{4})\s*$/) || [])[1];
    const tail = a.toLowerCase().replace(/\bmt\b/g, 'mount').replace(/\bst\.? (?=[a-z]+$)/g, 'st ').replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
    const pt = poa.find(p => p.name === pc), cands = sub.filter(s => s.st === st && (' ' + tail).endsWith(' ' + s.name.toLowerCase())).sort((x, y) => y.name.length - x.name.length || (pt ? km(x, pt) - km(y, pt) : 0));
    const top = cands.filter(s => s.name.length === cands[0]?.name.length), home = pt || top.length === 1 ? top[0] || pt : undefined;
    if (!home) { // no usable address: only an open-data site of the same name, owned by this council, will do
      const w = words(f.name), own = L.filter(l => l.state === st && c.slug.split('-').some(x => x.length > 3 && (l.owner || '').toLowerCase().includes(x)) && w.size && [...w].every(x => words(l.name).has(x)));
      if (own.length) { out[`${c.key}/${f.id}`] = [n4(own[0].lat), n4(own[0].lng)]; exact++; continue; }
      none.push(`${c.key}/${f.id} | ${f.address}`); continue; }
    const w = words(f.name), sName = street(f.address), hit = L.filter(l => l.state === st && km(l, home) < 6).map(l => { const lw = words(l.name), both = [...w].filter(x => lw.has(x)).length, road = sName && street(l.address) === sName; return { l, s: (road ? 1 : 0) + (w.size && both === Math.min(w.size, lw.size) && both ? 1 : 0) }; }).sort((x, y) => y.s - x.s || km(x.l, home) - km(y.l, home))[0];
    if (hit && hit.s >= 1) { out[`${c.key}/${f.id}`] = [n4(hit.l.lat), n4(hit.l.lng)]; exact++; } else out[`${c.key}/${f.id}`] = [home.lat, home.lng, 1];
  } }
fs.writeFileSync('data/coords.json', JSON.stringify(out, null, 0).replace(/\],/g, '],\n') + '\n');
console.log(`${sub.length} suburbs, ${poa.length} postcodes, ${Object.keys(out).length} tips placed (${exact} exact), ${none.length} without a position`); none.forEach(x => console.log('  ', x));
