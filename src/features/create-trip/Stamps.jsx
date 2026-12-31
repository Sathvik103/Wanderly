import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { POPULAR_DESTINATIONS } from '../../data/mockData';
import Goat from './Goat';
import { labelOf, shortName, stampPhoto } from './scenes';

const TRAY = ['dest-goa', 'dest-manali', 'dest-kerala', 'dest-jaipur', 'dest-kashmir', 'dest-meghalaya'].map((id) =>
  POPULAR_DESTINATIONS.find((place) => place.id === id)
);
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A perforated photo stamp. */
export function StampFace({ image, name, children }) {
  return (
    <span className="ct-stamp-lift">
      <span className="ct-stamp-paper">
        <span className="ct-stamp-photo">
          {children}
          {image && <img src={image} alt="" loading="lazy" decoding="async" width="160" height="180" />}
        </span>
        <span className="ct-stamp-name">{name}</span>
      </span>
    </span>
  );
}

const shuffled = (list) => {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
};

/** Popular places as stamps. Pointing at one tries it on the card, choosing one sticks it. */
export default function Stamps({ destination, onPreview, onPick }) {
  const [spin, setSpin] = useState(null);
  const [landed, setLanded] = useState('');
  const queue = useRef(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Draws the next run ahead of the press, so its photographs are ready. */
  const prepare = () => {
    if (queue.current) return;
    queue.current = shuffled(POPULAR_DESTINATIONS.filter((place) => labelOf(place) !== destination)).slice(0, 8);
    queue.current.forEach((place) => { new Image().src = stampPhoto(place); });
  };

  const surprise = (event) => {
    if (spin) return;
    const button = event.currentTarget;
    prepare();
    const run = queue.current;
    queue.current = null;
    const land = (place) => {
      setSpin(null);
      setLanded(`Surprise: ${place.name}`);
      onPick(place, button);
    };
    if (still()) {
      land(run.at(-1));
      return;
    }
    const step = (index) => {
      setSpin(run[index]);
      timer.current = setTimeout(() => (index === run.length - 1 ? land(run[index]) : step(index + 1)), 70 + index * 24);
    };
    step(0);
  };

  return (
    <div className="ct-tray">
      {TRAY.map((place) => {
        const label = labelOf(place);
        const chosen = destination === label;
        return (
          <button
            key={place.id}
            type="button"
            aria-pressed={chosen}
            aria-label={label}
            onClick={(event) => onPick(place, event.currentTarget)}
            onPointerEnter={(event) => event.pointerType === 'mouse' && onPreview(label)}
            onPointerLeave={() => onPreview('')}
            onFocus={(event) => event.currentTarget.matches(':focus-visible') && onPreview(label)}
            onBlur={() => onPreview('')}
            className="ct-stamp"
          >
            <StampFace image={stampPhoto(place)} name={place.id === 'dest-kerala' ? 'Munnar' : shortName(place)} />
          </button>
        );
      })}
      <button type="button" aria-label="Surprise us with a destination" aria-disabled={Boolean(spin)} onPointerEnter={prepare} onFocus={prepare} onClick={surprise} className="ct-stamp is-surprise">
        <StampFace image={spin ? stampPhoto(spin) : ''} name={spin ? shortName(spin) : 'Surprise us'}>
          <Goat className="ct-stamp-goat" />
        </StampFace>
      </button>
      <span role="status" className="sr-only">{landed}</span>
    </div>
  );
}

/** The chosen stamp on the postcard. It flies over from the tray, then sits a little crooked. */
export function StuckStamp({ place, from, compact = false }) {
  const root = useRef(null);

  useLayoutEffect(() => {
    const node = root.current;
    // The strip and the card are both in the page; only the one on screen takes the stamp.
    if (!node.offsetParent || !node.animate) return undefined;
    if (still()) {
      const fade = node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      return () => fade.cancel();
    }
    const source = compact ? null : from?.current;
    const rest = getComputedStyle(node).transform;
    let start = 'rotate(2deg) scale(1.25)';
    if (source) {
      const parent = node.offsetParent.getBoundingClientRect();
      const x = source.left - parent.left - node.offsetLeft;
      const y = source.top - parent.top - node.offsetTop;
      start = `translate(${x}px, ${y}px) rotate(0deg) scale(${source.width / node.offsetWidth})`;
    }
    const flight = node.animate(
      [{ transform: start, opacity: source ? 1 : 0 }, { transform: rest, opacity: 1 }],
      { duration: source ? 460 : 260, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
    );
    flight.onfinish = () => { if (from) from.current = null; };
    return () => flight.cancel();
  }, [compact, from]);

  return (
    <span ref={root} aria-hidden="true" className={`ct-stuck ${compact ? 'is-compact' : ''}`}>
      <StampFace image={stampPhoto(place)} name={place.id === 'dest-kerala' ? 'Munnar' : shortName(place)} />
    </span>
  );
}
