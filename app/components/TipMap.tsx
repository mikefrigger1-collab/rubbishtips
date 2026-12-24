'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
type Pt = [number, number, string, string, number, number?];
type Place = { name: string; st: string; lat: number; lng: number };
const km = (a: number, b: number, p: Pt) => { const t = Math.PI / 180; return Math.hypot((p[1] - b) * t * Math.cos(a * t), (p[0] - a) * t) * 6371; };

// Nothing loads until the visitor asks for the nearest tips or the map. The location stays in the browser.
export default function TipMap() {
  const [near, setNear] = useState<{ p: Pt; d: number }[]>([]), [msg, setMsg] = useState(''), [map, setMap] = useState(false);
  const el = useRef<HTMLDivElement>(null), pts = useRef<Pt[] | null>(null);
  const load = async () => pts.current ??= await (await fetch('/map/points.json')).json() as Pt[];
  const places = useRef<Promise<Place[]> | null>(null), [q, setQ] = useState(''), [hits, setHits] = useState<Place[]>([]);
  // The suburb list (ABS, about 210 KB compressed) loads when someone starts a search.
  const loadPlaces = () => places.current ??= fetch('/places.txt').then(r => { if (!r.ok) throw new Error(); return r.text(); }).then(t => t.trim().split('\n').map(l => { const [name, st, lat, lng] = l.split('|'); return { name, st, lat: +lat, lng: +lng }; })).catch(e => { places.current = null; throw e; });
  const match = async (text: string) => {
    const t = text.toLowerCase().replace(/[,]/g, ' ').replace(/\s+/g, ' ').trim(), st = t.match(/ (nsw|vic|qld|sa|wa|tas|nt|act)( \d{4})?$/)?.[1], pc = t.match(/\b\d{4}$/)?.[0], name = t.replace(/ \d{4}$/, '').replace(st ? new RegExp(` ${st}$`) : /$^/, '');
    if (t.length < 3) return [];
    const list = await loadPlaces(), key = /^\d+$/.test(name) ? pc || name : name;
    return list.filter(p => p.name.toLowerCase().startsWith(key) && (!st || !p.st || p.st.toLowerCase() === st)).sort((a, b) => Number(b.name.toLowerCase().replace(/ \(.*/, '') === key) - Number(a.name.toLowerCase().replace(/ \(.*/, '') === key) || a.name.replace(/ \(.*/, '').length - b.name.replace(/ \(.*/, '').length).slice(0, 12);
  };
  const label = (p: Place) => p.st ? `${p.name}, ${p.st}` : p.name;
  const rank = async (a: number, b: number, from: string) => { const l = (await load()).map(p => ({ p, d: km(a, b, p) })).sort((x, y) => x.d - y.d).slice(0, 8); const ok = l.filter(x => x.d < 200); setNear(ok); setMsg(l[0].d > 80 ? `We have not listed a tip within 80 km of ${from} yet.${ok.length ? ' These are the closest ones we have.' : ' Check with the council.'}` : `Closest tips to ${from}`); };
  const go = (p: Place) => { setQ(label(p)); setHits([]); rank(p.lat, p.lng, label(p)).catch(() => setMsg('The tip list did not load. Try again.')); };
  const search = async (text: string) => { try { const m = await match(text), base = (p: Place) => p.name.toLowerCase().replace(/ \(.*/, ''), same = m.filter(p => p.st && base(p) === base(m[0]));
    if (same.length > 1 && !m.some(p => label(p).toLowerCase() === text.toLowerCase())) { setNear([]); setHits(same); setMsg(`There is more than one ${same[0].name.replace(/ \(.*/, '')}. Pick yours from the list.`); } else if (m[0]) go(m[0]); else setMsg(`We could not find "${text}". Check the spelling, or try the postcode.`); } catch { setMsg('The suburb list did not load. Try again.'); } };
  const typing = useRef(0);
  const type = async (text: string) => { setQ(text); const n = ++typing.current; try { const m = await match(text); if (n === typing.current) setHits(m); } catch { /* reported on submit */ } };
  // The search box on the homepage sends visitors here with ?q=
  useEffect(() => { const t = new URLSearchParams(location.search).get('q')?.trim(); if (t) { setQ(t); search(t); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const locate = () => {
    if (!navigator.geolocation) return setMsg('Your browser cannot share a location.');
    setMsg('Finding your location…');
    navigator.geolocation.getCurrentPosition(async pos => { try { const { latitude: a, longitude: b } = pos.coords; await rank(a, b, 'you'); } catch { setMsg('The tip list did not load. Try again.'); } }, () => setMsg('Location was not shared. Pick a city below instead.'));
  };
  useEffect(() => {
    if (!map || !el.current) return; let m: import('leaflet').Map | undefined, off = false;
    (async () => {
      const [L] = await Promise.all([import('leaflet').then(x => x.default), import('leaflet/dist/leaflet.css')]); const list = await load(); if (off) return;
      const lm = m = L.map(el.current!, { preferCanvas: true }).setView([-27, 134], 4);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(lm);
      for (const [lat, lng, name, path, ok] of list) { const a = document.createElement('a'); a.href = path; a.textContent = name; L.circleMarker([lat, lng], { radius: 7, color: '#fff', weight: 1.5, fillColor: ok ? '#0b7a55' : '#6b7772', fillOpacity: .95 }).bindPopup(a).addTo(lm); }
    })().catch(() => setMsg('The map did not load. Try again.'));
    return () => { off = true; m?.remove(); };
  }, [map]);
  const btn = 'rounded-lg px-5 py-3 font-semibold';
  return (
    <div>
      <form role="search" className="mt-5 max-w-xl" onSubmit={e => { e.preventDefault(); typing.current++; setHits([]); if (q.trim()) search(q); }}>
        <label htmlFor="q" className="font-semibold">Suburb or postcode</label>
        <div className="mt-2 flex gap-2"><input id="q" type="search" autoComplete="off" value={q} onFocus={() => { loadPlaces().catch(() => {}); }} onChange={e => type(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-muted bg-white px-4 py-3" /><button className={`${btn} bg-brand-600 text-white`}>Search</button></div>
        {hits.length > 0 && <ul className="card mt-2 p-1" aria-label="Matching places">{hits.map(p => <li key={label(p) + p.lat}><button type="button" onClick={() => go(p)} className="w-full rounded-md px-3 py-2.5 text-left hover:bg-brand-50">{label(p)}</button></li>)}</ul>}
      </form>
      <div className="mt-4 flex flex-wrap gap-3"><button onClick={locate} className={`${btn} border border-line bg-white`}>Use my location</button>{!map && <button onClick={() => setMap(true)} className={`${btn} border border-line bg-white`}>Show the map</button>}</div>
      <p role="status" className="my-3">{msg}</p>
      {near.length > 0 && <ol className="grid gap-2">{near.map(({ p, d }) => <li key={p[3]} className="card flex justify-between gap-4 py-3"><Link href={p[3]} prefetch={false}>{p[2]}</Link><span className="whitespace-nowrap text-muted">{p[5] ? 'about ' : ''}{d < 10 && !p[5] ? d.toFixed(1) : Math.max(1, Math.round(d))} km</span></li>)}</ol>}
      {near.length > 0 && <p className="note mt-2">Distances are in a straight line from the centre of the suburb or from your location. The drive is longer.</p>}
      {map && <><div ref={el} className="mt-4 h-[60vh] rounded-xl border border-line" /><p className="note mt-2">Green: checked. Grey: listed, not yet checked.</p></>}
    </div>
  );
}
