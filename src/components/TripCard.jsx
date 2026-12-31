import React from 'react';
import { ArrowRight, Copy } from 'lucide-react';
import { Link } from 'react-router-dom';
import SmartImage from './SmartImage';
import StatusMark from './StatusMark';
import { MemberAvatarGroup } from './MemberAvatar';
import { formatCurrency, formatDateRange, getTripDurationDays } from '../utils/formatters';
import { getGroupPreferences } from '../utils/preferences';

export default function TripCard({ trip, onDuplicate }) {
  const memberCount = trip.members?.length || trip.expectedMembers || 1;
  const groupPreferences = getGroupPreferences(trip);
  const generationStatus = trip.generation?.status;
  const isGenerating = generationStatus === 'pending' || generationStatus === 'running';
  const generationFailed = generationStatus === 'failed' && !(trip.itinerary?.length > 0);
  const isCompleted = trip.status === 'Completed';
  const durationDays = getTripDurationDays(trip.startDate, trip.endDate);
  const totalExpenses = (trip.expenses || []).reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);

  return (
    <article className="lift group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-card">
      <div className="h-44 overflow-hidden bg-pale sm:h-48">
        <SmartImage
          src={trip.coverImage}
          alt=""
          fallbackLabel={trip.destination}
          className="photo-zoom h-full w-full object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <StatusMark
            status={trip.status}
            tone={generationFailed ? 'alert' : isGenerating ? 'wait' : undefined}
          >
            {isGenerating ? 'Building itinerary' : generationFailed ? 'Itinerary failed, open to retry' : trip.status}
          </StatusMark>
          <span className="shrink-0 text-sm text-muted">
            {durationDays} {durationDays === 1 ? 'day' : 'days'}
          </span>
        </div>

        <h3 className="mt-3 line-clamp-2 text-xl font-bold leading-tight text-ink [overflow-wrap:anywhere]">
          {/* Stretched over the card so the whole thing opens the trip. */}
          <Link to={`/trips/${trip.id}`} className="after:absolute after:inset-0">
            {trip.name}
          </Link>
        </h3>
        <p className="mt-1 truncate text-sm text-muted">{trip.destination}</p>

        <dl className="mt-5 divide-y divide-line border-y border-line text-sm">
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted">Dates</dt>
            <dd className="text-right font-medium text-ink">{formatDateRange(trip.startDate, trip.endDate)}</dd>
          </div>
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted">{isCompleted ? 'Spent' : 'Group budget'}</dt>
            <dd className="tnum font-medium text-ink">
              {formatCurrency(isCompleted ? totalExpenses : groupPreferences.totalGroupBudget)}
            </dd>
          </div>
          {!isCompleted && (
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">Preferences in</dt>
              <dd className="tnum font-medium text-ink">
                {groupPreferences.submittedCount} of {memberCount}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <MemberAvatarGroup members={trip.members || []} max={4} size="xs" />
          {isCompleted && onDuplicate ? (
            <button
              type="button"
              onClick={() => onDuplicate(trip)}
              className="tap relative z-10 inline-flex min-h-9 items-center gap-1.5 rounded border border-slate-300 bg-white px-3 text-sm font-semibold text-ink hover:border-navy"
            >
              <Copy className="h-3.5 w-3.5" />
              Plan again
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-action">
              Open
              <ArrowRight className="arrow-nudge h-4 w-4" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
