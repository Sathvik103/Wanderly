import React from 'react';
import { RIDGE, heightAt } from './scenes';

const PACKS = ['#78B8ED', '#DCEEFF', '#5A9CDA', '#B9D8F5'];
const MAX = 8;

function Hiker({ index }) {
  const pole = index % 3 === 0;
  return (
    <svg viewBox="0 0 20 34" className="h-full w-full overflow-visible" fill="none">
      <rect x="3.4" y="10.4" width="6.4" height="10" rx="2.4" fill={PACKS[index % PACKS.length]} />
      <circle cx="11.6" cy="5.2" r="3.7" fill="#fff" />
      <path d="M8.6 11.4c0-1.4 1-2.4 2.6-2.4 1.9 0 3 1.1 3 2.8l.4 9.2H8.2z" fill="#fff" />
      <path d="M10 20.5 7.8 33M12.6 20.5l3 12.5" stroke="#fff" strokeWidth="2.7" strokeLinecap="round" />
      {pole && <path d="M13.6 13.5l4 3.2M18 13.2 18.6 33" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />}
    </svg>
  );
}

/** One small figure per traveller, standing on the ridge. Past eight, the rest are counted. */
export default function Travellers({ count }) {
  const total = Math.max(1, Math.floor(Number(count)) || 1);
  const visible = Math.min(MAX, total);
  const xAt = (index) => 7 + index * 9.3;

  return (
    <div aria-hidden="true" className="absolute inset-0">
      {Array.from({ length: visible }, (_, index) => (
        <span key={index} className="ct-hiker" style={{ left: `${xAt(index)}%`, top: `${heightAt(RIDGE, xAt(index)) + 1.5}%` }}>
          <span className="ct-hiker-in" style={{ '--tall': 0.88 + ((index * 5) % 4) * 0.06 }}>
            <Hiker index={index} />
          </span>
        </span>
      ))}
      {total > MAX && (
        <span className="ct-more tnum" style={{ left: `${xAt(MAX) - 1}%`, top: `${heightAt(RIDGE, xAt(MAX))}%` }}>
          +{total - MAX}
        </span>
      )}
    </div>
  );
}
