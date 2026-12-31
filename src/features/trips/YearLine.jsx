import React from 'react';
import { Link } from 'react-router-dom';
import SmartImage from '../../components/SmartImage';
import { getTripPhotos } from '../../data/photoLibrary';
import { formatDateRange } from '../../utils/formatters';
import { getTiming, localDay } from '../../utils/tripInsights';

/** The months ahead as one line, with each trip and invitation pinned on its first day. */
export default function YearLine({ trips, invitations = [], onOpenInvitations }) {
  const now = new Date();
  // A few days of lead-in, so today is never against the edge.
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
  const items = [
    ...trips.map((trip) => ({ id: trip.id, name: trip.name, trip, from: localDay(trip.startDate), dates: formatDateRange(trip.startDate, trip.endDate), note: getTiming(trip).short })),
    ...invitations.map((invite) => ({
      id: invite.id, name: invite.tripName, invite, from: localDay(invite.startDate),
      trip: { ...invite, name: invite.tripName }, dates: formatDateRange(invite.startDate, invite.endDate), note: 'Invitation',
    })),
  ].filter((item) => item.from && item.from >= new Date(now.getFullYear(), now.getMonth(), now.getDate())).sort((a, b) => a.from - b.from);
  if (!items.length) return null;

  const last = items[items.length - 1].from;
  const span = Math.min(12, Math.max(5, (last.getFullYear() - start.getFullYear()) * 12 + last.getMonth() - start.getMonth() + 2));
  const end = new Date(start.getFullYear(), start.getMonth() + span, 1);
  const at = (date) => ((date - start) / (end - start)) * 100;
  const months = Array.from({ length: span }, (_, index) => new Date(start.getFullYear(), start.getMonth() + index, 1)).filter((month) => month >= start);

  // Labels need about a quarter of the line, so close trips drop to the next lane.
  const lanes = [];
  const placed = items.filter((item) => at(item.from) <= 100).map((item) => {
    const x = Math.min(at(item.from), 76);
    let lane = lanes.findIndex((edge) => edge <= x);
    if (lane < 0) lane = lanes.length;
    lanes[lane] = x + 26;
    return { ...item, x, lane };
  });

  return (
    <section aria-label="The months ahead" className="panel hidden overflow-x-auto p-5 sm:block sm:p-7" data-scroller>
      <div className="relative min-w-[46rem]" style={{ height: `${4.25 + lanes.length * 4.75}rem` }}>
        {months.map((month, index) => (
          <span key={index} className="absolute inset-y-0 border-l border-line pl-2.5 text-[15px] font-medium text-muted" style={{ left: `${at(month)}%` }}>
            {month.toLocaleDateString('en-US', { month: 'short' })}
            {(index === 0 || month.getMonth() === 0) && <span className="tnum block text-sm">{month.getFullYear()}</span>}
          </span>
        ))}
        <span className="absolute bottom-0 top-0 w-0.5 bg-action" style={{ left: `${at(now)}%` }}>
          <span className="absolute bottom-0 left-2 text-sm font-semibold text-action">Today</span>
        </span>
        {placed.map((item) => {
          const body = (
            <>
              <SmartImage src={getTripPhotos(item.trip, { width: 200, max: 1 })[0].src} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
              <span className="min-w-0 pr-2 text-left">
                <span className="block truncate text-[15px] font-bold leading-tight text-ink">{item.name}</span>
                <span className="tnum block truncate text-sm text-muted">{item.dates}</span>
                <span className={`tnum block text-sm font-semibold ${item.invite ? 'text-amber-700' : 'text-action'}`}>{item.note}</span>
              </span>
            </>
          );
          const classes = `tap absolute flex w-[17rem] items-center gap-3 rounded-2xl bg-white p-1.5 shadow-card hover:bg-pale ${item.invite ? 'border-2 border-dashed border-slate-300' : 'border border-line'}`;
          const style = { left: `${item.x}%`, top: `${3.5 + item.lane * 4.75}rem` };
          return item.invite ? (
            <button key={item.id} type="button" onClick={onOpenInvitations} className={classes} style={style}>{body}</button>
          ) : (
            <Link key={item.id} to={`/trips/${item.id}`} className={classes} style={style}>{body}</Link>
          );
        })}
      </div>
    </section>
  );
}
