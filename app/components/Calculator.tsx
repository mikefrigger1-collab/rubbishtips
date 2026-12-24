'use client';
import { useState } from 'react';
export type CalcRow = { id: string; group: string; label: string; amount: number; unit: string };

// Adds up checked prices only. It never estimates a price the council has not published.
export default function Calculator({ rows }: { rows: CalcRow[] }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const total = rows.reduce((n, r) => n + r.amount * (qty[r.id] || 0), 0);
  return (
    <div className="card">
      <ul className="divide-y divide-line">
        {rows.map(r => (
          <li key={r.id} className="flex items-center justify-between gap-4 py-2.5">
            <label htmlFor={`q-${r.id}`}><span className="font-medium">{r.group}</span><span className="block text-sm text-muted">{r.label} (${r.amount} {r.unit})</span></label>
            <input id={`q-${r.id}`} type="number" inputMode="decimal" min={0} step={/tonne/.test(r.unit) ? 0.1 : 1} placeholder="0" className="w-20 rounded-lg border border-line px-3 py-2 text-right"
              onChange={e => setQty({ ...qty, [r.id]: Math.max(0, Number(e.target.value) || 0) })} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-lg font-semibold" aria-live="polite">Total: ${total.toFixed(2)}</p>
      <p className="note">Before any free allowance, voucher or minimum charge.</p>
    </div>
  );
}
