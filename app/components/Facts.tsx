import type { Fact } from '../../lib/data';
import { ITEMS, itemLabel, isHousehold, money, host } from '../../lib/format';
import { longDate } from '../../lib/site';

export function PriceTable({ facts, note, site }: { facts: Fact[]; note?: string; site?: (f: Fact) => string }) {
  const prices = facts.filter(f => f.kind === 'price');
  if (!prices.length) return null;
  const table = (list: Fact[]) => {
    const labels = [...new Set(ITEMS.map(i => i[1]))].filter(l => list.some(f => itemLabel(f.itemKey) === l));
    return (
      <div className="card overflow-x-auto p-0">
        <table>
          <thead><tr><th scope="col">What it covers</th><th scope="col" className="text-right">Price</th></tr></thead>
          {labels.map(l => (
            <tbody key={l}>
              <tr><th scope="rowgroup" colSpan={2} className="bg-brand-50 text-ink">{l}</th></tr>
              {list.filter(f => itemLabel(f.itemKey) === l).map(f => <tr key={f.id}><td>{f.text}{site?.(f) && <span className="note block">{site(f)}</span>}</td><td className="num">{f.amount !== null && money(f.amount)}<span className="block text-xs font-normal text-muted">{f.amount ? f.unit.replace(/,?\s*\(?(ex|excl\.?|excluding) GST\)?/i, '') : ''}{f.exGst && f.amount !== null && ' excl. GST'}</span></td></tr>)}
            </tbody>
          ))}
        </table>
      </div>
    );
  };
  const home = prices.filter(isHousehold), trade = prices.filter(f => !isHousehold(f));
  const years = [...new Set(prices.map(f => f.feeYear).filter(y => /^20/.test(y)))];
  return (
    <>
      {home.length > 0 && table(home)}
      {trade.length > 0 && <details className="mt-4"><summary className="cursor-pointer font-medium">Commercial prices ({trade.length})</summary><div className="mt-3">{table(trade)}</div></details>}
      <p className="note mt-2">{years.length ? `The source gives the fee year as ${years.join(' and ')}. ` : 'The source does not name the fee year. '}Checked {longDate(prices[0].checked)}. {note}</p>
    </>
  );
}

export function FactList({ title, facts, kinds }: { title: string; facts: Fact[]; kinds: string[] }) {
  const list = facts.filter(f => kinds.includes(f.kind));
  if (!list.length) return null;
  return <section><h2>{title}</h2><ul className="card list-disc space-y-2 pl-9">{list.map(f => <li key={f.id}>{f.text}</li>)}</ul></section>;
}

export function Sources({ facts, extra = [] }: { facts: Fact[]; extra?: string[] }) {
  const urls = [...new Set([...extra, ...facts.flatMap(f => [f.sourceUrl, ...(f.moreSources || [])])])].filter(Boolean);
  if (!urls.length) return null;
  return (
    <details className="mt-10 text-sm">
      <summary className="cursor-pointer font-medium">Sources ({urls.length}){facts[0] ? `, checked ${longDate(facts[0].checked)}` : ''}</summary>
      <ul className="mt-2 space-y-1 break-all">{urls.map(u => <li key={u}><a href={u} rel="noopener">{host(u)}{new URL(u).pathname}</a></li>)}</ul>
    </details>
  );
}
