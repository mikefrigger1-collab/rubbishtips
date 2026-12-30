import { cities, councils, label, tipByPath } from '../../../lib/data';
export const dynamic = 'force-static';
// Compact points for the map: [lat, lng, name, path, checked, 1 when the position is only the suburb's centre]
export function GET() {
  const old = cities().flatMap(c => c.locations.map(l => { const path = `/${c.slug}/${l.slug}/`, hit = tipByPath(path); return hit?.tip.status === 'closed' || hit?.tip.status === 'not-public' ? null : [l.latitude, l.longitude, hit ? label(hit.tip) : l.name, path, hit ? 1 : 0]; }));
  const added = councils().flatMap(c => c.facilities.filter(f => !f.existingSlug && !f.shared && f.pos && f.status === 'open').map(f => [f.pos![0], f.pos![1], label(f), f.path, 1, ...(f.pos![2] ? [1] : [])]));
  return Response.json([...old.filter(Boolean), ...added]);
}
