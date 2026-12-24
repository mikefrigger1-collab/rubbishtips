import fs from 'fs';
import path from 'path';
import { EMAIL, STATES } from './site';
import { GUIDES, guideCities, guideIndexable } from './guides';

export type Fact = { id: string; kind: string; facilityIds: string[]; item: string; itemKey: string; loadKey: string; customer: string; load: string; amount: number | null; unit: string; feeYear: string; text: string; sourceUrl: string; quote: string; checked: string; exGst?: boolean; moreSources?: string[] };
export type Facility = { id: string; name: string; address: string; operator: string; type: string; status: string; officialUrl: string; sourceUrl: string; path: string; checked: string; existingSlug?: string; shared?: boolean; lat?: number; lng?: number; pos?: [number, number, number?] };
export type Council = { key: string; name: string; state: string; slug: string; checked: string; intro?: string; facilities: Facility[]; facts: Fact[] };
export type Listing = { name: string; slug: string; address: string; latitude: number; longitude: number; type: string };
export type City = { name: string; slug: string; state: string; coordinates: { lat: number; lng: number }; locations: Listing[] };

const root = process.cwd();
const json = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

let councilCache: Council[] | undefined;
export function councils(): Council[] {
  if (councilCache) return councilCache;
  const dir = path.join(root, 'data/councils');
  const edits = fs.existsSync(path.join(root, 'data/edits.json')) ? json('data/edits.json') : {};
  councilCache = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => {
    const c = json(`data/councils/${f}`); const e = edits[c.key] || {};
    return { ...c, name: e.name || c.name, intro: e.intro, facts: c.facts.filter((x: Fact) => !(e.drop || []).includes(x.id)).map((x: Fact) => ({ ...x, text: e.text?.[x.id] || x.text })) };
  });
  // Positions for sorting by distance. A third value of 1 means the suburb's centre, so it never goes in structured data.
  const pos = json('data/coords.json') as Record<string, [number, number, number?]>;
  for (const c of councilCache) for (const f of c.facilities) f.pos = f.lat && f.lng ? [f.lat, f.lng] : pos[`${c.key}/${f.id}`];
  // A site used by several councils has one page, under the council named second in shared-sites.json. The others link to it.
  for (const [from, to] of Object.entries(json('data/shared-sites.json') as Record<string, string>)) {
    const find = (s: string) => { const [k, id] = s.split('/'); return councilCache!.find(c => c.key === k)?.facilities.find(f => f.id === id); };
    const a = find(from), b = find(to);
    if (a && b) { a.path = b.path; a.name = b.name; a.shared = true; }
  }
  return councilCache!;
}
// Canberra and Darwin have a city page but no listings in the old data file.
export function cities(): City[] {
  const list: City[] = json('data/locations.json').cities;
  for (const [name, state, lat, lng] of [['Canberra', 'ACT', -35.28, 149.13], ['Darwin', 'NT', -12.46, 130.85]] as const)
    if (!list.some(c => c.name === name)) list.push({ name, slug: name.toLowerCase(), state, coordinates: { lat, lng }, locations: [] });
  return list;
}
export const councilPath = (c: Council) => `/${c.state}/${c.slug}/`;
export const stateBySlug = (s: string) => STATES.find(x => x.slug === s);
export const councilBySlug = (state: string, slug: string) => councils().find(c => c.state === state && c.slug === slug);
export const factsFor = (c: Council, f: Facility) => c.facts.filter(x => x.facilityIds.includes(f.id));
// Which site a fact belongs to, when it is not true of every open site in the council area.
export const siteNote = (c: Council, f: Fact) => f.facilityIds.length && publicTips(c).some(t => !f.facilityIds.includes(t.id)) ? c.facilities.filter(t => f.facilityIds.includes(t.id)).map(t => t.name).join(', ') : '';
export const publicTips = (c: Council) => c.facilities.filter(f => f.status !== 'closed' && f.status !== 'not-public');

export function tipByPath(p: string) {
  for (const c of councils()) { const f = c.facilities.find(x => x.path === p && !x.shared); if (f) return { council: c, tip: f }; }
}
// Cities a council belongs to, worked out from which old city pages hold its tips.
export const councilsInCity = (city: City) => councils().filter(c => c.facilities.some(f => f.path.startsWith(`/${city.slug}/`)) || (city.locations.length === 0 && c.state === city.state.toLowerCase() && c.slug === city.slug));

const has = (fs_: Fact[], ...kinds: string[]) => fs_.some(f => kinds.includes(f.kind));
// The indexing rule: a tip page needs checked hours or a checked price, or a checked closure.
export const tipIndexable = (c: Council, f: Facility) => f.status === 'closed' || has(factsFor(c, f), 'price', 'hours');
export const councilIndexable = (c: Council) => has(c.facts, 'price') && has(c.facts, 'hours');
export const stateIndexable = (s: string) => councils().some(c => c.state === s && councilIndexable(c));
export const cityIndexable = (city: City) => councilsInCity(city).some(councilIndexable);

export function indexablePages(): { path: string; lastmod?: string }[] {
  const cs = councils(); const latest = cs.map(c => c.checked).sort().pop();
  return [
    { path: '/', lastmod: latest }, { path: '/map/' }, { path: '/guides/', lastmod: latest }, { path: '/about/' }, { path: '/methodology/' }, { path: '/updates/', lastmod: latest }, ...(EMAIL ? [{ path: '/contact/' }] : []),
    { path: '/privacy/' }, { path: '/terms/' },
    ...GUIDES.filter(g => guideIndexable(g, cs)).map(g => ({ path: `/guides/${g.slug}/`, lastmod: latest })),
    ...GUIDES.flatMap(g => guideCities(g, cs).map(m => ({ path: `/guides/${g.slug}/${m.slug}/`, lastmod: latest }))),
    ...STATES.filter(s => stateIndexable(s.slug)).map(s => ({ path: `/${s.slug}/`, lastmod: cs.filter(c => c.state === s.slug).map(c => c.checked).sort().pop() })),
    ...cities().filter(cityIndexable).map(c => ({ path: `/${c.slug}/`, lastmod: councilsInCity(c).map(x => x.checked).sort().pop() })),
    ...cs.filter(councilIndexable).map(c => ({ path: councilPath(c), lastmod: c.checked })),
    ...cs.flatMap(c => c.facilities.filter(f => !f.shared && tipIndexable(c, f)).map(f => ({ path: f.path, lastmod: f.checked }))),
  ];
}
