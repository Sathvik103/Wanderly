import React, { useEffect, useId, useRef, useState } from 'react';
import PostcardBack from './PostcardBack';
import PostcardScene from './PostcardScene';
import Postmark from './Postmark';
import Travellers from './Travellers';
import { StuckStamp } from './Stamps';
import { RIDGE, nightsBetween, nightsLabel, placeFor, labelOf, sceneFor } from './scenes';

const line = (points) => points.map(([x, y]) => `${x} ${y}`).join('L');
const BACK_RIDGE = [[0, 12], [12, 22], [24, 4], [36, 15], [47, 2], [60, 14], [74, 0], [86, 13], [100, 5]];

/** Shows its content from left to right by sliding two boxes against each other. */
function Unroll({ open, children }) {
  return (
    <span className={`ct-unroll ${open ? 'is-open' : ''}`}>
      <span>{children}</span>
    </span>
  );
}

function Route({ from, to }) {
  return (
    <div className="ct-route">
      <svg viewBox="0 0 340 34" className="block w-full overflow-visible" fill="none">
        <circle cx="7" cy="28" r="4.5" fill={from ? '#fff' : 'none'} stroke="#fff" strokeWidth="2" />
        <path d="M333 30c-5-5.5-7.5-9-7.5-12.5a7.5 7.5 0 0 1 15 0c0 3.5-2.5 7-7.5 12.5Z" fill={to ? '#fff' : 'none'} stroke="#fff" strokeWidth="2" />
      </svg>
      <Unroll open={Boolean(from && to)}>
        <svg viewBox="0 0 340 34" className="block w-full overflow-visible" fill="none">
          <path d="M18 24C92-4 236-6 318 20" stroke="#78B8ED" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.1 8" />
        </svg>
      </Unroll>
      <div className="mt-1.5 flex justify-between gap-4 text-[15px] font-semibold leading-tight">
        <span className={`min-w-0 truncate ${from ? '' : 'text-pale'}`}>{from || 'Starting from'}</span>
        <span className={`min-w-0 truncate text-right ${to ? '' : 'text-pale'}`}>{to || 'Going to'}</span>
      </div>
    </div>
  );
}

const cityOf = (text = '') => text.split(',')[0].trim();

/** What the card says, for people who cannot see it. */
export function describe(form) {
  const nights = nightsLabel(nightsBetween(form.startDate, form.endDate));
  const people = Number(form.memberCount) || 1;
  return `Postcard preview: ${form.name?.trim() || 'untitled trip'}, ${cityOf(form.startingLocation) || 'no start yet'} to ${
    cityOf(form.destination) || 'no destination yet'
  }, ${nights.toLowerCase()}, ${people} ${people === 1 ? 'traveller' : 'travellers'}.`;
}

/** The picture side. `compact` is the strip used on phones and tablets. */
export function PostcardFront({ form, preview, stampFrom, compact = false }) {
  const id = useId();
  const destination = preview || form.destination;
  const place = placeFor(form.destination);
  const stamp = place && labelOf(place) === form.destination ? place : null;
  const name = form.name?.trim();
  const from = cityOf(form.startingLocation);
  const to = cityOf(destination);
  const size = !name || name.length < 20 ? 'is-short' : name.length < 38 ? 'is-medium' : 'is-long';

  return (
    <>
    <div role="img" aria-label={describe(form)} className={`ct-front ${compact ? 'is-compact' : ''}`}>
      <PostcardScene src={sceneFor(destination)} />
      <div className="ct-haze" />
      <div className="ct-ridge">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <clipPath id={id}><path d={`M${line(RIDGE)}L100 101L0 101Z`} /></clipPath>
          </defs>
          <path d={`M${line(BACK_RIDGE)}L100 101L0 101Z`} fill="#255C95" />
          <path d={`M${line(RIDGE)}L100 101L0 101Z`} fill="#123B63" />
          <g clipPath={`url(#${id})`} stroke="#78B8ED" strokeOpacity="0.16" fill="none">
            {[10, 21, 34, 49].map((drop) => (
              <path key={drop} vectorEffect="non-scaling-stroke" d={`M${line(RIDGE.map(([x, y]) => [x, y * (1 - drop / 90) + drop + 3]))}`} />
            ))}
          </g>
        </svg>
        <Travellers count={form.memberCount} />
      </div>
      <div className="ct-words">
        <p className={`ct-display ct-name ${size}`}>{name || 'Your next trip'}</p>
        {compact ? (
          <p className="mt-0.5 truncate text-[15px] font-medium">
            {from && to ? `${from} to ${to}` : to || (from ? `From ${from}` : 'Pick a destination')}
          </p>
        ) : (
          <Route from={from} to={to} />
        )}
      </div>
      <Postmark start={form.startDate} end={form.endDate} />
      <div className="ct-grain" />
    </div>
    {stamp && <StuckStamp key={stamp.id} place={stamp} from={stampFrom} compact={compact} />}
    </>
  );
}

/**
 * The card beside the form. It lies flat, and leans towards the pointer on hover. Once the
 * climb is `finished` it turns over to show the written side.
 */
export default function Postcard({ form, preview, stampFrom, finished = false, onInvite }) {
  const card = useRef(null);
  const [turned, setTurned] = useState(false);

  // The goat reaches the summit first, then the card turns.
  useEffect(() => {
    if (!finished) {
      setTurned(false);
      return undefined;
    }
    const timer = setTimeout(() => setTurned(true), 480);
    return () => clearTimeout(timer);
  }, [finished]);

  const settle = () => { card.current.style.transform = ''; };
  useEffect(settle, [turned]);

  const lean = (event) => {
    if (turned || event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    card.current.style.transform = `rotateX(${y * -5}deg) rotateY(${x * 6}deg)`;
  };

  return (
    <div className="ct-stage" onPointerMove={lean} onPointerLeave={settle}>
      <div ref={card} className="ct-card">
        <div className={`ct-flip ${turned ? 'is-turned' : ''}`}>
          <div className="ct-side" inert={turned ? '' : undefined}>
            <PostcardFront form={form} preview={preview} stampFrom={stampFrom} />
          </div>
          {finished && (
            <div className="ct-side is-back" inert={turned ? undefined : ''}>
              <PostcardBack form={form} onInvite={onInvite} />
            </div>
          )}
        </div>
      </div>
      {finished && (
        <button type="button" onClick={() => setTurned((value) => !value)} className="ct-turn">
          {turned ? 'See the picture side' : 'See the written side'}
        </button>
      )}
    </div>
  );
}
