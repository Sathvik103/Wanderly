import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import Button from '../../components/Button';
import PeakScene from '../../components/PeakScene';
import SmartImage from '../../components/SmartImage';
import { MemberAvatarGroup } from '../../components/MemberAvatar';
import { formatDateRange } from '../../utils/formatters';
import { useScene } from '../../hooks/useScene';

/** Dashboard opening: the next trip as a card standing in front of the mountain. */
export default function NextTripBanner({ trip, startsIn }) {
  const root = useRef(null);
  const card = useRef(null);

  useScene(root, ({ x, y }) => {
    if (card.current) card.current.style.transform = `rotateY(${x * 7 - 5}deg) rotateX(${y * -5}deg) translateZ(0)`;
  });

  return (
    <section ref={root} className="relative isolate overflow-hidden rounded-3xl text-white shadow-card">
      <PeakScene />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(18,59,99,0.86),rgba(18,59,99,0.5)_46%,rgba(18,59,99,0)_78%)]" />
      <div className="relative grid min-h-[22rem] gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          {trip ? (
            <>
              <p className="text-lg font-medium text-pale">{startsIn}</p>
              <h1 className="mt-2 line-clamp-3 text-[clamp(2.25rem,5vw,4.25rem)] font-bold leading-[0.98] tracking-[-0.04em] [overflow-wrap:anywhere]">
                {trip.name}
              </h1>
              <p className="mt-4 text-lg text-white">{trip.destination}</p>
            </>
          ) : (
            <>
              <h1 className="max-w-[11ch] text-[clamp(2.25rem,5vw,4.25rem)] font-bold leading-[0.98] tracking-[-0.04em]">
                Plan the next one together
              </h1>
              <p className="mt-4 max-w-md text-lg leading-relaxed">
                Pick a place and dates, invite the group, and agree on the budget before anything is booked.
              </p>
            </>
          )}
          <div className="mt-7 flex flex-wrap gap-2.5">
            {trip && (
              <Button to={`/trips/${trip.id}`} variant="inverse" iconRight={<ArrowRight className="h-4 w-4" />}>
                Open trip
              </Button>
            )}
            <Button to="/trips/new" variant={trip ? 'inverseOutline' : 'inverse'} iconLeft={<Plus className="h-4 w-4" />}>
              Create trip
            </Button>
          </div>
        </div>

        {trip && (
          <div className="hidden justify-self-end [perspective:1000px] lg:col-span-5 lg:block">
            <Link
              ref={card}
              to={`/trips/${trip.id}`}
              tabIndex={-1}
              aria-hidden="true"
              className="group block w-[19rem] overflow-hidden rounded-2xl bg-white text-ink shadow-float will-change-transform"
            >
              <span className="block h-44 overflow-hidden">
                <SmartImage src={trip.coverImage} alt="" eager className="photo-zoom h-full w-full object-cover" />
              </span>
              <span className="flex items-center justify-between gap-3 px-5 py-4">
                <span className="tnum text-[15px] font-semibold">{formatDateRange(trip.startDate, trip.endDate)}</span>
                <MemberAvatarGroup members={trip.members || []} max={3} size="xs" />
              </span>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
