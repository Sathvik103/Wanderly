import React, { useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import Button from '../../components/Button';
import SmartImage from '../../components/SmartImage';
import { formatCurrency } from '../../utils/formatters';
import { useScene } from '../../hooks/useScene';

/**
 * Places on a curved wall. Scrolling the page walks along it; each card turns to face you as
 * it passes the centre. With reduced motion it is a plain sideways-scrolling row.
 */
export default function PlaceGallery({ destinations, onSelect }) {
  const root = useRef(null);
  const track = useRef(null);
  const cards = useRef([]);

  useScene(root, ({ p, vw, x }) => {
    const row = track.current;
    if (!row) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const travel = Math.max(0, row.scrollWidth - vw);
    const shift = -travel * p;
    row.style.transform = `translate3d(${shift}px, 0, 0)`;
    const bend = vw < 640 ? 16 : 26;
    cards.current.forEach((card) => {
      if (!card) return;
      const centre = card.offsetLeft + card.offsetWidth / 2 + shift;
      const away = Math.max(-1.3, Math.min(1.3, (centre - vw / 2) / (vw / 2)));
      card.firstChild.style.transform = `rotateY(${away * -bend + x * 2}deg) translateZ(${Math.abs(away) ** 1.6 * 60 - 40}px)`;
      card.querySelector('[data-pan]').style.transform = `translate3d(${away * -7}%, 0, 0) scale(1.18)`;
    });
  });

  return (
    <section ref={root} className="relative h-[340svh] bg-navy text-white motion-reduce:h-auto">
      <div className="sticky top-0 flex h-[100svh] min-h-[620px] flex-col justify-center overflow-hidden pb-6 pt-20 motion-reduce:h-auto">
        <div className="frame flex flex-wrap items-end justify-between gap-5">
          <h2 className="text-[clamp(2.4rem,6vw,5rem)] font-bold leading-[0.98] tracking-[-0.04em]">Start with a place</h2>
          <Button to="/explore" variant="inverseOutline" iconRight={<ArrowRight className="h-4 w-4" />}>
            All destinations
          </Button>
        </div>

        <div className="mt-8 [perspective:1300px] motion-reduce:overflow-x-auto sm:mt-10">
          <ul ref={track} className="flex w-max gap-4 px-[max(1rem,calc((100vw-84rem)/2+2.5rem))] will-change-transform [transform-style:preserve-3d] sm:gap-9">
            {destinations.map((place, index) => (
              <li
                key={place.id}
                ref={(element) => {
                  cards.current[index] = element;
                }}
                className="w-[74vw] max-w-[23rem] shrink-0 [transform-style:preserve-3d] sm:w-[23rem]"
              >
                <button
                  type="button"
                  onClick={() => onSelect(place)}
                  onFocus={(event) => {
                    // Keyboard focus walks the page to the card, since the row itself does not scroll.
                    if (!event.currentTarget.matches(':focus-visible')) return;
                    const section = root.current;
                    const room = section.offsetHeight - window.innerHeight;
                    const top = section.getBoundingClientRect().top + window.scrollY;
                    if (room > 0) window.scrollTo({ top: top + (room * index) / (destinations.length - 1), behavior: 'instant' });
                  }}
                  className="group relative block h-[56svh] max-h-[34rem] min-h-[21rem] w-full overflow-hidden rounded-3xl bg-ink text-left will-change-transform focus-visible:outline-white"
                >
                  <span data-pan className="absolute inset-0 block will-change-transform">
                    <SmartImage src={place.image} alt="" fallbackLabel="" className="h-full w-full object-cover" />
                  </span>
                  <span className="absolute inset-x-0 bottom-0 block bg-[linear-gradient(180deg,transparent,rgba(15,33,56,0.9)_56%)] p-6 pt-24">
                    <span className="block text-[1.75rem] font-bold leading-[1.05] tracking-[-0.03em]">{place.name}</span>
                    <span className="tnum mt-2 flex items-center justify-between gap-3 text-base">
                      {place.duration}, {formatCurrency(place.avgBudget)} each
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-navy transition-colors duration-200 group-hover:bg-sky">
                        <ArrowRight className="h-5 w-5" />
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
