import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Star,
  Ticket,
} from 'lucide-react';
import SmartImage from '../../components/SmartImage';
import { formatCurrency } from '../../utils/formatters';

function inferCategory(activity) {
  if (activity.category) return activity.category;
  const text = `${activity.title || ''} ${activity.description || ''}`.toLowerCase();
  if (/check-?in|check-?out|hotel|resort|stay|hostel/.test(text)) return 'HOTEL CHECK-IN';
  if (/breakfast/.test(text)) return 'BREAKFAST';
  if (/lunch/.test(text)) return 'LUNCH';
  if (/dinner/.test(text)) return 'DINNER';
  if (/cafe|restaurant|food|dining|eat/.test(text)) return 'DINING';
  if (/market|shop|bazaar|mall|souvenir/.test(text)) return 'SHOPPING';
  if (/trek|kayak|raft|scuba|hike|adventure|surf|paragliding|zip/.test(text)) return 'ADVENTURE';
  if (/train|bus|flight|transfer|airport|station|drive|taxi/.test(text)) return 'TRANSPORT';
  return (activity.slot || 'ACTIVITY').toUpperCase();
}

function formatTravelMinutes(minutes) {
  const val = Number(minutes) || 0;
  if (val < 60) return `${val} min`;
  const hrs = Math.floor(val / 60);
  const rem = val % 60;
  return rem ? `${hrs} hr ${rem} min` : `${hrs} hr`;
}

function formatEntryCost(activity) {
  const cost = Number(activity.cost) || 0;
  if (activity.priceStatus === 'verified' && cost === 0) {
    return 'Free entry';
  }
  if (activity.priceStatus === 'unavailable' && cost === 0) {
    return 'Price unavailable';
  }
  if (cost === 0 && !activity.priceStatus) {
    return 'Free / Unverified';
  }
  return `Est. ${formatCurrency(cost)} / person`;
}

export default function ItineraryActivityCard({
  activity,
  stopNumber,
  isSelected = false,
  onSelect,
}) {
  const [expanded, setExpanded] = useState(false);
  const eyebrowCategory = inferCategory(activity);
  const costText = formatEntryCost(activity);
  const hasScheduleWindow = Boolean(activity.startTime && activity.endTime);
  const timeText = hasScheduleWindow
    ? `${activity.startTime} – ${activity.endTime}`
    : activity.startTime || '';
  const hasValidCoords =
    Array.isArray(activity.coords) &&
    activity.coords.length === 2 &&
    Number.isFinite(Number(activity.coords[0])) &&
    Number.isFinite(Number(activity.coords[1]));
  const hasRating = Number.isFinite(Number(activity.rating)) && Number(activity.rating) > 0;

  return (
    <article
      onClick={() => onSelect?.(activity.id)}
      className={`group rounded-2xl border bg-white p-3.5 shadow-card transition-[border-color,box-shadow] duration-200 ${
        onSelect ? 'cursor-pointer' : ''
      } ${
        isSelected
          ? 'border-action ring-1 ring-action/25'
          : 'border-line hover:border-action/45'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {/* Inset Rounded Photo (Left) */}
        <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-pale sm:h-[7.5rem] sm:w-[10.5rem]">
          <SmartImage
            src={activity.image}
            alt={activity.title}
            fallbackLabel={activity.title}
            className="h-full w-full object-cover photo-zoom"
          />
          {activity.imageAttribution && activity.image && (
            <span className="absolute bottom-1.5 right-1.5 max-w-[90%] truncate rounded bg-black/55 px-1.5 py-0.5 text-xs text-white/90">
              {activity.imageLicense || 'Wikimedia'}
            </span>
          )}
        </div>

        {/* Sleek Details (Right) */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2 sm:flex-nowrap">
            <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
              {/* Slot and time */}
              <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-medium text-muted">
                <span className="inline-block lowercase first-letter:uppercase">{eyebrowCategory}</span>
                {timeText && (
                  <>
                    <span>·</span>
                    <span className="font-semibold normal-case text-muted">{timeText}</span>
                  </>
                )}
              </p>

              {/* Title */}
              <h5 className="mt-0.5 text-lg font-bold leading-snug tracking-[-0.02em] text-ink">
                {activity.title}
              </h5>

              {/* Location */}
              <p className="mt-0.5 truncate text-xs text-muted">
                {activity.address || activity.location}
              </p>
            </div>

            {/* Compact right-side action */}
            <div className="flex shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
              {activity.sourceUrl && (
                <a
                  href={activity.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:border-action/40 hover:text-action"
                >
                  <span>Source</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded border border-line bg-white px-2.5 py-1 text-xs font-semibold text-muted transition-colors hover:border-action/40 hover:text-action"
              >
                <span>{expanded ? 'Less' : 'Details'}</span>
                {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            </div>
          </div>

          {/* Inline Meta Row */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            {hasRating && (
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <Star className="h-3 w-3 fill-ink text-ink" />
                {Number(activity.rating).toFixed(1)}
                {Number(activity.reviewCount) > 0 && (
                  <span className="font-normal text-muted">({activity.reviewCount} reviews)</span>
                )}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-muted" />
              Visit: {activity.duration || 'Recommended stop'}
            </span>
            {activity.travelTimeMinutes > 0 && (
              <span className="inline-flex items-center gap-1">
                <Navigation className="h-3 w-3 text-muted" />
                Travel: {formatTravelMinutes(activity.travelTimeMinutes)}
                {activity.travelDistanceKm > 0 ? ` · ${activity.travelDistanceKm} km` : ''}
              </span>
            )}
            <span className="inline-flex items-center gap-1 font-medium text-ink">
              <Ticket className="h-3 w-3 text-action" />
              {costText}
            </span>
          </div>

          {/* Short description */}
          {activity.description && (
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
              {activity.description}
            </p>
          )}
        </div>
      </div>

      {/* Expandable Details */}
      {expanded && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-3 space-y-1.5 rounded border border-line bg-paper p-3 text-xs text-muted"
        >
          {activity.openingHours && (
            <p>
              <strong className="text-ink">Opening hours:</strong> {activity.openingHours}
            </p>
          )}
          {activity.operatingDays && (
            <p>
              <strong className="text-ink">Operating days:</strong> {activity.operatingDays}
            </p>
          )}
          {activity.travelTimeMinutes > 0 && (
            <p className="flex items-start gap-1.5">
              <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-action" />
              <span>
                From <strong className="text-ink">{activity.travelFrom || 'previous stop'}</strong>:{' '}
                {formatTravelMinutes(activity.travelTimeMinutes)}
                {activity.travelDistanceKm > 0 ? ` (${activity.travelDistanceKm} km)` : ''} ·{' '}
                {activity.travelEstimateSource === 'geographic'
                  ? 'geographic estimate (no live traffic)'
                  : 'OSRM road routing estimate (no live traffic)'}
              </span>
            </p>
          )}
          {activity.priceNote && (
            <p>
              <strong className="text-ink">Price note:</strong> {activity.priceNote}
            </p>
          )}
          {hasValidCoords && (
            <p>
              <strong className="text-ink">Coordinates:</strong> {Number(activity.coords[0]).toFixed(5)},{' '}
              {Number(activity.coords[1]).toFixed(5)}
            </p>
          )}
          {activity.imageAttribution && (
            <p className="flex flex-wrap items-center gap-2">
              <span>
                <strong className="text-ink">Photo:</strong> {activity.imageAttribution}
                {activity.imageLicense ? ` (${activity.imageLicense})` : ''}
              </span>
              {activity.imageSourceUrl && (
                <a
                  href={activity.imageSourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-action hover:underline"
                >
                  Image source
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
