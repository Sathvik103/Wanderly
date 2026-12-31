import React from 'react';
import { formatCurrency } from '../utils/formatters';

export const SUGGESTED_BUDGETS = [3000, 5000, 8000, 10000, 15000, 20000];
export const MAX_BUDGET = 1000000;

// Most trips cost far less than the ceiling, so the slider spends its travel on small amounts.
const SLIDER_STEPS = 1000;
const toBudget = (position) => {
  const raw = MAX_BUDGET * (position / SLIDER_STEPS) ** 3;
  const step = raw < 20000 ? 500 : raw < 100000 ? 1000 : 10000;
  return Math.max(1, Math.round(raw / step) * step);
};
const toPosition = (budget) => Math.round(Math.cbrt(budget / MAX_BUDGET) * SLIDER_STEPS);

export default function BudgetSelector({
  value,
  onChange,
  label = 'Budget per person',
  id = 'budget',
}) {
  const numericValue = Number(value);
  const sliderValue = Number.isFinite(numericValue) && numericValue > 0
    ? Math.min(MAX_BUDGET, numericValue)
    : 1;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-2">
        <label htmlFor={id} className="text-xs font-semibold text-ink">{label}</label>
        {Number.isSafeInteger(numericValue) && numericValue > 0 && (
          <span className="text-sm font-bold text-action">
            {formatCurrency(numericValue)}
          </span>
        )}
      </div>
      <div className="flex items-center rounded border border-[#c5d6e6] bg-white focus-within:border-action">
        <span aria-hidden="true" className="pl-3 text-sm font-semibold text-muted">₹</span>
        <input
          id={id}
          type="number"
          min="1"
          max={MAX_BUDGET}
          step="1"
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Enter your budget"
          className="h-11 w-full border-0 bg-transparent px-2.5 text-base text-ink sm:text-sm"
        />
      </div>
      <input
        type="range"
        min="0"
        max={SLIDER_STEPS}
        step="1"
        value={toPosition(sliderValue)}
        onChange={(event) => onChange(String(toBudget(Number(event.target.value))))}
        aria-label={`${label} slider`}
        aria-valuetext={formatCurrency(sliderValue)}
        className="mt-4 w-full accent-action"
      />
      <div className="mt-1 flex justify-between text-xs text-muted">
        <span>₹1</span>
        <span>₹1,25,000</span>
        <span>₹10,00,000</span>
      </div>
      <div className="mt-3">
        <p className="mb-2 text-xs font-semibold text-muted">Suggested budgets</p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_BUDGETS.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => onChange(String(amount))}
              aria-pressed={numericValue === amount}
              className={`rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                numericValue === amount
                  ? 'border-action bg-action/10 text-action'
                  : 'border-line bg-white text-muted hover:border-action/50'
              }`}
            >
              {formatCurrency(amount)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
