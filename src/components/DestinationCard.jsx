import React from 'react';
import { ArrowRight } from 'lucide-react';
import SmartImage from './SmartImage';
import { formatCurrency } from '../utils/formatters';

/** A place in the index: photograph, name, facts. The whole card starts a trip there. */
export default function DestinationCard({ destination, onSelect, featured = false }) {
  return (
    <article className={`lift group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-card ${featured ? 'lg:grid lg:grid-cols-12' : ''}`}>
      <div className={`overflow-hidden bg-pale ${featured ? 'aspect-[16/10] lg:col-span-8 lg:aspect-auto lg:min-h-[27rem]' : 'aspect-[4/3]'}`}>
        <SmartImage
          src={destination.image}
          alt=""
          fallbackLabel={destination.name}
          eager={featured}
          className="photo-zoom h-full w-full object-cover"
        />
      </div>

      <div className={`flex flex-1 flex-col p-5 sm:p-6 ${featured ? 'lg:col-span-4 lg:p-9' : ''}`}>
        <h2 className={`font-bold leading-tight text-ink ${featured ? 'text-2xl lg:text-[2.25rem] lg:leading-[1.05] lg:tracking-[-0.03em]' : 'text-xl'}`}>
          <button
            type="button"
            onClick={() => onSelect?.(destination)}
            className="text-left after:absolute after:inset-0"
          >
            {destination.name}
          </button>
        </h2>
        <p className="mt-1 text-sm text-muted">{destination.vibe}</p>
        <p className={`mt-3 leading-relaxed text-ink ${featured ? 'text-base' : 'line-clamp-2 text-sm'}`}>
          {destination.description}
        </p>
        {featured && destination.highlights?.length > 0 && (
          <ul className="mt-5 hidden text-sm text-ink lg:block">
            {destination.highlights.slice(0, 3).map((highlight) => (
              <li key={highlight} className="border-t border-line py-2">{highlight}</li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex items-end justify-between gap-4 pt-4 text-sm">
          <p className="tnum text-ink">
            <span className="font-semibold">{formatCurrency(destination.avgBudget)}</span>
            <span className="text-muted"> each, {destination.duration}</span>
          </p>
          <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-action">
            Plan trip
            <ArrowRight className="arrow-nudge h-4 w-4" />
          </span>
        </div>
      </div>
    </article>
  );
}
