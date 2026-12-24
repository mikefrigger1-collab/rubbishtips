// Check an editor's file against its pack. Usage: node scripts/check-edits.mjs <editor dir> <council key...>
import fs from 'fs';
const [, , dir, ...keys] = process.argv; let bad = 0; const err = (k, m) => { bad++; console.log(`${k}: ${m}`); };
const nums = s => (String(s ?? '').match(/\d[\d,]*(?:\.\d+)?/g) || []).map(n => String(Number(n.replace(/,/g, ''))));
for (const k of keys) {
  let o; try { o = JSON.parse(fs.readFileSync(`${dir}/out/${k}.json`, 'utf8')); } catch (e) { err(k, `cannot read out file: ${e.message}`); continue; }
  const p = JSON.parse(fs.readFileSync(`${dir}/packs/${k}.json`, 'utf8')), facts = Object.fromEntries(p.facts.map(f => [f.id, f])), held = Object.fromEntries(p.heldFacts.map(f => [f.id, f])), hs = Object.fromEntries(p.heldSites.map(f => [f.id, f]));
  const extra = Object.keys(o).filter(x => !['intro', 'drop', 'text', 'fix', 'fixSites', 'notes'].includes(x)); if (extra.length) err(k, `unknown keys ${extra}`);
  const lint = (w, s) => { if (/[—–]/.test(s)) err(k, `${w}: em or en dash`); if (/\b(today|currently|at present|right now|council page|web ?page|page (says|lists)|according to|brochure|as printed|pdf|not confirmed|we (found|could))\b/i.test(s)) err(k, `${w}: banned or research wording: ${s}`); if (/\b(0\d[ \d]{7,}|1[38]00[ \d]{4,}|13 ?\d\d ?\d\d)\b/.test(s)) err(k, `${w}: phone number`); };
  const num = (w, s, src) => { const ok = new Set(nums(src)); for (const n of nums(s)) if (!ok.has(n)) err(k, `${w}: number ${n} is not in the checked fact`); };
  const live = p.facts.filter(f => !(o.drop || []).includes(f.id));
  if (!o.intro || o.intro.length < 80 || o.intro.length > 420) err(k, 'intro must be 80 to 420 characters'); else { lint('intro', o.intro); num('intro', o.intro, JSON.stringify([live.map(f => [f.text, f.amount, f.load]), o.fix || {}, o.text || {}, p.sites.length])); }
  for (const id of o.drop || []) if (!facts[id]) err(k, `drop: no fact ${id}`);
  for (const [id, t] of Object.entries(o.text || {})) { const f = facts[id]; if (!f) { err(k, `text: no accepted fact ${id}`); continue; } lint(id, t); num(id, t, `${f.text} ${f.amount} ${f.load} ${f.quote}`); }
  for (const [id, x] of Object.entries(o.fix || {})) { const f = held[id]; if (!f) { err(k, `fix: no held fact ${id}`); continue; } if (f.checker?.verdict !== 'corrected') { err(k, `fix ${id}: only 'corrected' facts can be fixed`); continue; } if (!x.text) err(k, `fix ${id}: needs text`); lint(id, x.text || ''); num(id, `${x.text} ${x.amount ?? ''}`, `${f.text} ${f.amount} ${f.load} ${f.quote} ${JSON.stringify(f.checker)}`); }
  for (const id of Object.keys(o.fixSites || {})) if (hs[id]?.checker?.verdict !== 'corrected') err(k, `fixSites ${id}: only 'corrected' held sites`);
  for (const f of live) { const t = o.text?.[f.id] || f.text; if (/\b(according to|web ?page|page (says|lists)|as printed|brochure (says|lists))\b/i.test(t)) err(k, `${f.id}: still has research wording: ${t}`); if (/\b(today|currently)\b/i.test(t)) err(k, `${f.id}: today/currently: ${t}`); if (/[—–]/.test(t)) err(k, `${f.id}: dash: ${t}`); }
}
console.log(bad ? `${bad} problems` : 'all clean'); process.exit(bad ? 1 : 0);
