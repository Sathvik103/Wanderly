import React, { useRef } from 'react';
import PeakScene from '../../components/PeakScene';
import SmartImage from '../../components/SmartImage';
import { POPULAR_DESTINATIONS } from '../../data/mockData';
import { formatDateRange } from '../../utils/formatters';
import { useScene } from '../../hooks/useScene';

/** The trip taking shape beside the form. The photograph follows the destination as it is typed. */
export default function TripPreviewCard({ form }) {
  const root = useRef(null);
  const card = useRef(null);
  const typed = (form.destination || '').trim().toLowerCase();
  const place =
    typed.length > 2 && POPULAR_DESTINATIONS.find((item) => `${item.name}, ${item.country}`.toLowerCase().includes(typed));
  const travellers = Number(form.memberCount) || 1;

  useScene(root, ({ x, y }) => {
    card.current.style.transform = `rotateY(${x * 5 - 3}deg) rotateX(${y * -4}deg)`;
  });

  return (
    <div ref={root} className="[perspective:1200px]">
      <div ref={card} className="relative h-[34rem] overflow-hidden rounded-3xl bg-navy text-white shadow-float will-change-transform">
        {place ? (
          <SmartImage key={place.id} src={place.image} alt="" fallbackLabel="" eager className="tab-enter absolute inset-0 h-full w-full object-cover" />
        ) : (
          <PeakScene width={1400} />
        )}
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,transparent_34%,rgba(15,33,56,0.9)_82%)]" />
        <div className="absolute inset-x-0 bottom-0 p-7">
          <p className="line-clamp-3 text-[2rem] font-bold leading-[1.02] tracking-[-0.035em] [overflow-wrap:anywhere]">
            {form.name?.trim() || 'Your next trip'}
          </p>
          <p className="mt-2 text-lg">{form.destination?.trim() || 'Pick a destination'}</p>
          <p className="tnum mt-4 border-t border-white/30 pt-4 text-base">
            {form.startDate && form.endDate ? `${formatDateRange(form.startDate, form.endDate)}, ` : ''}
            {travellers} {travellers === 1 ? 'traveller' : 'travellers'}
          </p>
        </div>
      </div>
    </div>
  );
}
