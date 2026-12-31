import React from 'react';

/** One figure on a rule: label, number, and a line of context. */
export default function BudgetCard({ label, value, subtext, progress }) {
  return (
    <div className="panel min-w-0 p-4 sm:p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="tnum mt-1.5 text-[1.75rem] font-bold leading-none tracking-[-0.03em] text-ink [overflow-wrap:anywhere] sm:text-[2.125rem]">
        {value}
      </p>
      {typeof progress === 'number' && (
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-line">
          <div
            className="bar-grow h-full rounded-full bg-action"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
      {subtext && <p className="mt-2 text-sm leading-snug text-muted">{subtext}</p>}
    </div>
  );
}
