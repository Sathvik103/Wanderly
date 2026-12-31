import React, { useLayoutEffect, useRef } from 'react';
import Goat from './Goat';
import { heightAt } from './scenes';

/** The climb, as percentages of the trail's box: low on the left, summit on the right. */
const CLIMB = [
  [0, 86], [8, 76], [14, 80], [21, 69], [28, 72], [36, 60], [43, 64], [50, 51], [57, 54], [64, 42], [71, 46], [79, 29], [85, 32], [92, 14], [100, 25],
];
const CAMPS = [
  { x: 8, label: 'Basics' },
  { x: 36, label: 'Crew' },
  { x: 64, label: 'Preferences' },
  { x: 92, label: 'Review' },
];
/** The ridge carried on past both ends, so that it runs off the page. */
const RANGE = [[-70, 104], [-40, 92], [-22, 97], ...CLIMB, [112, 18], [126, 34], [170, 30]];
/** The sky above the ridge, as wide as the window: dawn breaks behind the mountain. */
const SKY = `polygon(0 0, 100% 0, ${[...RANGE]
  .reverse()
  .map(([x, y]) => `calc(50vw + (100% - 100vw) * ${x / 100}) calc(12rem + (100% - 12rem) * ${y / 100})`)
  .join(', ')})`;
const path = `M${CLIMB.map(([x, y]) => `${x} ${y}`).join('L')}`;

function Tent({ state }) {
  const fill = state === 'done' ? '#E07020' : state === 'now' ? '#123B63' : '#fff';
  const edge = state === 'next' ? '#586A81' : fill;
  return (
    <svg viewBox="0 0 26 20" fill="none" className="h-full w-full overflow-visible">
      <path d="M13 2 24 18.5H2Z" fill={fill} stroke={edge} strokeWidth="2" strokeLinejoin="round" />
      <path d="M13 8.5 17.5 18.5h-9Z" fill={state === 'next' ? edge : '#fff'} />
    </svg>
  );
}

function Flag({ state }) {
  return (
    <svg viewBox="0 0 26 34" fill="none" className="h-full w-full overflow-visible">
      <path d="M6 33V2" stroke="#123B63" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M7 3.5 23 8.5 7 14.5Z" fill={state === 'next' ? '#fff' : '#E07020'} stroke={state === 'next' ? '#586A81' : '#E07020'} strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

/** Where the goat lands between two camps: the high points of the ridge, then the camp. */
function landings(from, to) {
  const [low, high] = from < to ? [from, to] : [to, from];
  const between = CLIMB.filter(([x]) => x > low + 2 && x < high - 2).map(([x]) => x);
  const stops = from < to ? between : between.reverse();
  return [from, ...stops, to].map((x) => [x, heightAt(CLIMB, x)]);
}

export default function Trail({ step }) {
  const box = useRef(null);
  const goat = useRef(null);
  const turn = useRef(null);
  const last = useRef(step);
  const here = CAMPS[step - 1];

  useLayoutEffect(() => {
    const previous = last.current;
    last.current = step;
    if (previous === step || !goat.current.animate) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const fade = goat.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease' });
      return () => fade.cancel();
    }
    const { offsetWidth: w, offsetHeight: h } = box.current;
    const stops = landings(CAMPS[previous - 1].x, here.x);
    const at = ([x, y], up = 0) => `translate(${((x - here.x) / 100) * w}px, ${((y - heightAt(CLIMB, here.x)) / 100) * h - up}px)`;
    const frames = [{ transform: at(stops[0]), easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' }];
    stops.slice(1).forEach((stop, index) => {
      const before = stops[index];
      const top = [(before[0] + stop[0]) / 2, Math.min(before[1], stop[1])];
      frames.push({ transform: at(top, 16), easing: 'cubic-bezier(0.6, 0, 0.8, 0.3)' });
      frames.push({ transform: at(stop), easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' });
    });
    const hop = goat.current.animate(frames, { duration: 500 * Math.abs(step - previous) ** 0.5, delay: 80, fill: 'backwards' });
    if (step < previous) {
      turn.current.style.transform = 'scaleX(-1)';
      hop.onfinish = () => { turn.current.style.transform = ''; };
    }
    return () => {
      hop.cancel();
      if (turn.current) turn.current.style.transform = '';
    };
  }, [step, here.x]);

  return (
    <div ref={box} className="ct-trail">
      <span aria-hidden="true" className={`ct-sun-sky ${step === CAMPS.length ? 'is-up' : ''}`} style={{ clipPath: SKY }}><span className="ct-dawn" /><span className="ct-sun" /></span>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
        <defs>
          <linearGradient id="ct-slope" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#B9D8F5" stopOpacity="0.75" />
            <stop offset="1" stopColor="#B9D8F5" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`M${RANGE.map(([x, y]) => `${x} ${y}`).join('L')}L170 118L-70 118Z`} fill="url(#ct-slope)" />
        <path d={path} stroke="#586A81" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0.1 8" vectorEffect="non-scaling-stroke" />
      </svg>
      <span aria-hidden="true" className="ct-climbed" style={{ '--left': `${here.x - 100}%`, '--back': `${100 - here.x}%` }}>
        <span>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
            <path d={path} stroke="#E07020" strokeWidth="4.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </span>
      </span>
      <ol aria-label="Progress">
        {CAMPS.map((camp, index) => {
          const state = step > index + 1 ? 'done' : step === index + 1 ? 'now' : 'next';
          const summit = index === CAMPS.length - 1;
          return (
            <li key={camp.label} aria-current={state === 'now' ? 'step' : undefined} className={`ct-camp is-${state}`} style={{ left: `${camp.x}%`, top: `${heightAt(CLIMB, camp.x)}%` }}>
              <span aria-hidden="true" className={summit ? 'ct-flag' : 'ct-tent'}>{summit ? <Flag state={state} /> : <Tent state={state} />}</span>
              <span className="ct-camp-name">
                {camp.label}
                {state === 'done' && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <span ref={goat} aria-hidden="true" className="ct-goat" style={{ left: `${here.x}%`, top: `${heightAt(CLIMB, here.x)}%` }}>
        <span ref={turn} className="block"><Goat className="block w-full overflow-visible" /></span>
      </span>
    </div>
  );
}
