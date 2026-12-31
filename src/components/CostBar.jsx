import React from 'react';
import { formatCurrency } from '../utils/formatters';

const TONES = ['#123B63', '#3072B5', '#78B8ED', '#087E8B', '#9FB3C8'];

/** One bar split by category, with the figures beneath it. `items` is [[label, amount], ...]. */
export default function CostBar({ items, className = '' }) {
  const total = items.reduce((sum, [, amount]) => sum + (Number(amount) || 0), 0);
  return (
    <div className={className}>
      {total > 0 && (
        <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-full">
          {items.map(([label, amount], index) =>
            Number(amount) > 0 ? (
              <span key={label} style={{ width: `${(amount / total) * 100}%`, background: TONES[index % TONES.length] }} />
            ) : null
          )}
        </div>
      )}
      <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-3">
        {items.map(([label, amount], index) => (
          <div key={label}>
            <dt className="flex items-center gap-2 text-sm text-muted">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px]" style={{ background: TONES[index % TONES.length] }} />
              {label}
            </dt>
            <dd className="tnum mt-0.5 text-base font-semibold text-ink">{formatCurrency(amount || 0)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
