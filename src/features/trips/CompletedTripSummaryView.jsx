import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Printer,
  Trash2,
  Trophy,
  Utensils,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import MemberAvatar from '../../components/MemberAvatar';
import ParallaxPhoto from '../../components/ParallaxPhoto';
import Button from '../../components/Button';
import { calculateExpenseSplits } from '../../utils/splitCalculator';
import {
  formatCurrency,
  formatDate,
  formatDateRange,
  getTripDurationDays,
} from '../../utils/formatters';
import { getGroupPreferences } from '../../utils/preferences';

function cleanDayTitle(title = '', dayNumber) {
  const regex = new RegExp(`^\\s*day\\s*${dayNumber}\\s*[:\\-–—.]\\s*`, 'i');
  return String(title || '').replace(regex, '').trim() || `Day ${dayNumber}`;
}

function getWeekdayLabel(isoDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate || ''))) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return parsed.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}

function formatMinutes(minutes) {
  const mins = Number(minutes);
  if (!Number.isFinite(mins) || mins <= 0) return '—';
  const hrs = Math.floor(mins / 60);
  const rem = Math.round(mins % 60);
  if (hrs > 0 && rem > 0) return `${hrs}h ${rem}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${rem}m`;
}

function formatJourneyTime(raw) {
  if (!raw) return '—';
  if (/^\d{1,2}:\d{2}/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return String(raw);
  return parsed.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function TicketStrip({ stubLabel, stubTone = 'teal', fields, highlightLabel, highlightValue, highlightSub }) {
  const stubBg = stubTone === 'dark'
    ? 'bg-ink'
    : stubTone === 'navy'
      ? 'bg-navy'
      : 'bg-action';

  return (
    <div className="flex flex-col sm:flex-row overflow-hidden rounded border border-slate-300/80 bg-white">
      {/* Left colored stub */}
      <div className={`${stubBg} flex items-center justify-center px-4 py-3 sm:w-28 shrink-0 text-white`}>
        <span className="text-sm font-bold text-center leading-tight">
          {stubLabel}
        </span>
      </div>

      {/* Middle structured fields */}
      <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 divide-y divide-slate-100 sm:divide-y-0 sm:gap-y-2.5 p-3.5 sm:px-5 sm:py-3.5 text-xs">
        {fields.map((field) => (
          <div key={field.label} className={`pr-3 ${field.span ? 'col-span-2 sm:col-span-2' : ''}`}>
            <p className="text-xs font-bold text-muted">
              {field.label}
            </p>
            <p className="mt-0.5 font-semibold text-ink break-words">
              {field.value || '—'}
            </p>
          </div>
        ))}
      </div>

      {/* Perforated divider + warm cream right stub */}
      <div className="border-t sm:border-t-0 sm:border-l border-line bg-pale px-4 py-3 sm:w-44 shrink-0 flex flex-col items-center justify-center text-center">
        <p className="text-xs font-bold text-navy">
          {highlightLabel}
        </p>
        <p className="mt-1 text-base font-bold text-ink break-words">
          {highlightValue}
        </p>
        {highlightSub && (
          <p className="mt-0.5 text-xs font-medium text-navy">
            {highlightSub}
          </p>
        )}
      </div>
    </div>
  );
}

export default function CompletedTripSummaryView({
  trip,
  isOrganizer = false,
  onDuplicate,
  onDelete,
}) {
  const durationDays = getTripDurationDays(trip.startDate, trip.endDate);
  const members = trip.members || [];
  const memberCount = Math.max(1, members.length);
  const groupPreferences = useMemo(() => getGroupPreferences(trip), [trip]);
  const { totalSpent, memberBalances, settlements } = useMemo(
    () => calculateExpenseSplits(members, trip.expenses || []),
    [members, trip.expenses]
  );

  const itinerary = trip.itinerary || [];
  const totalStops = useMemo(
    () => itinerary.reduce((sum, day) => sum + (day.activities?.length || 0), 0),
    [itinerary]
  );

  const memberLookup = useMemo(() => {
    const map = {};
    members.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [members]);

  const categorySummary = useMemo(() => {
    const map = new Map();
    (trip.expenses || []).forEach((exp) => {
      const cat = exp.category || 'Other';
      map.set(cat, (map.get(cat) || 0) + (Number(exp.amount) || 0));
    });
    return Array.from(map.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);
  }, [trip.expenses]);

  const votingPlaces = useMemo(() => {
    return [...(trip.votingPlaces || [])].sort(
      (a, b) => (b.likes - b.dislikes) - (a.likes - a.dislikes)
    );
  }, [trip.votingPlaces]);

  const packingList = trip.packingList || [];
  const packedCount = packingList.filter((item) => item.packed).length;
  const packingPct = packingList.length > 0 ? Math.round((packedCount / packingList.length) * 100) : 0;

  const packingByCategory = useMemo(() => {
    const map = new Map();
    packingList.forEach((item) => {
      const cat = item.category || 'Other';
      const entry = map.get(cat) || { total: 0, packed: 0 };
      entry.total += 1;
      if (item.packed) entry.packed += 1;
      map.set(cat, entry);
    });
    return Array.from(map.entries());
  }, [packingList]);

  const transportPlan = trip.transportationPlan || {};
  const outbound = transportPlan.selectedOutbound?.mode ? transportPlan.selectedOutbound : null;
  const returnLeg = transportPlan.selectedReturn?.mode ? transportPlan.selectedReturn : null;
  const originLabel = trip.startingLocation || transportPlan.origin || trip.destination;
  const firstStop = transportPlan.firstLocation || itinerary[0]?.activities?.[0]?.location || trip.destination;
  const lastDay = itinerary[itinerary.length - 1];
  const lastStop = transportPlan.lastLocation || lastDay?.activities?.[lastDay.activities.length - 1]?.location || trip.destination;

  const travelerNames = members.map((m) => m.name).join(', ') || '—';
  const completedDateLabel = trip.completedAt ? formatDate(trip.completedAt) : formatDate(trip.endDate);
  const perPersonSpend = memberCount > 0 ? Math.round(totalSpent / memberCount) : 0;
  const remainingBudget = groupPreferences.totalGroupBudget - totalSpent;

  const weatherLine = useMemo(() => {
    const meta = trip.weatherMeta;
    if (meta && Number.isFinite(meta.tempMinC) && Number.isFinite(meta.tempMaxC)) {
      const rain = meta.rainProbabilityMax != null ? ` · ${Math.round(meta.rainProbabilityMax)}% rain` : '';
      return `${Math.round(meta.tempMinC)}°C – ${Math.round(meta.tempMaxC)}°C${rain}`;
    }
    return trip.weatherSummary || 'Not recorded';
  }, [trip.weatherMeta, trip.weatherSummary]);

  return (
    <div className="space-y-4">
      {/* Compact top controls outside the printed sheet */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-action transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Previous trips
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded border border-line bg-white px-3 py-2 text-xs font-semibold text-ink hover:bg-slate-50 transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
          {isOrganizer && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 rounded border border-line bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
          {onDuplicate && (
            <Button
              size="sm"
              iconLeft={<Copy className="h-4 w-4" />}
              onClick={onDuplicate}
            >
              Plan it again
            </Button>
          )}
        </div>
      </div>

      {/* Main Travel Dossier Sheet */}
      <article className="mx-auto max-w-5xl panel p-5 sm:p-8 space-y-7 print:border-0 print:shadow-none print:p-0">
        <header className="relative isolate -mx-5 -mt-5 overflow-hidden rounded-t-2xl bg-navy text-white sm:-mx-8 sm:-mt-8 print:mx-0 print:mt-0">
          <ParallaxPhoto src={trip.coverImage} eager />
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,33,56,0.1),rgba(15,33,56,0.86))]" />
          <div className="relative flex min-h-[19rem] flex-col justify-end p-6 sm:min-h-[23rem] sm:p-9">
            <h2 className="text-[clamp(2.25rem,6vw,4.5rem)] font-bold leading-[0.96] tracking-[-0.045em] [overflow-wrap:anywhere]">{trip.name}</h2>
            <p className="mt-3 text-lg">{trip.destination}</p>
            <p className="tnum text-base">Completed {completedDateLabel}</p>
          </div>
        </header>

        {/* Underlined Passport Metadata Grid */}
        <section className="grid gap-x-8 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          {[
            { label: 'Trip', value: trip.name },
            { label: 'Dates', value: `${formatDateRange(trip.startDate, trip.endDate)} (${durationDays} ${durationDays === 1 ? 'day' : 'days'})` },
            { label: 'Travelers', value: `${travelerNames} (${members.length})` },
            { label: 'From', value: originLabel },
            { label: 'Weather', value: weatherLine },
            { label: 'Status', value: `Completed · ${totalStops} itinerary ${totalStops === 1 ? 'stop' : 'stops'}` },
          ].map((item) => (
            <div key={item.label} className="flex items-baseline gap-2.5 border-b border-slate-300/80 pb-1.5 min-w-0">
              <span className="shrink-0 text-xs font-bold text-ink">{item.label}:</span>
              <span className="truncate text-xs font-medium text-slate-600">{item.value}</span>
            </div>
          ))}
          {trip.description && (
            <div className="sm:col-span-2 lg:col-span-3 flex items-baseline gap-2.5 border-b border-slate-300/80 pb-1.5">
              <span className="shrink-0 text-xs font-bold text-ink">Notes:</span>
              <span className="text-xs text-slate-600">{trip.description}</span>
            </div>
          )}
        </section>

        {/* Boarding-Pass Travel & Budget Strips */}
        <section className="space-y-3">
          <h3 className="text-xl font-bold tracking-[-0.02em] text-ink">
            Travel &amp; budget summary
          </h3>

          <TicketStrip
            stubLabel="Outbound"
            stubTone="teal"
            fields={[
              { label: 'Date', value: formatDate(trip.startDate) },
              { label: 'Mode / Operator', value: outbound ? `${outbound.modeLabel || outbound.mode}${outbound.operator ? ` · ${outbound.operator}` : ''}` : 'Not booked in app' },
              { label: 'Duration', value: outbound ? formatMinutes(outbound.durationMinutes) : '—' },
              { label: 'From', value: outbound?.origin || originLabel },
              { label: 'To', value: outbound?.destination || firstStop },
              { label: 'Time', value: outbound?.departureAt ? `${formatJourneyTime(outbound.departureAt)} → ${formatJourneyTime(outbound.arrivalAt)}` : '—' },
            ]}
            highlightLabel={outbound?.farePerPersonINR ? 'Fare / Person' : 'Leg status'}
            highlightValue={outbound?.farePerPersonINR ? formatCurrency(outbound.farePerPersonINR) : 'Logged'}
            highlightSub={outbound?.fareType && outbound.fareType !== 'unavailable' ? `${outbound.fareType} fare` : 'Start of trip'}
          />

          <TicketStrip
            stubLabel="Return"
            stubTone="navy"
            fields={[
              { label: 'Date', value: formatDate(trip.endDate) },
              { label: 'Mode / Operator', value: returnLeg ? `${returnLeg.modeLabel || returnLeg.mode}${returnLeg.operator ? ` · ${returnLeg.operator}` : ''}` : 'Not booked in app' },
              { label: 'Duration', value: returnLeg ? formatMinutes(returnLeg.durationMinutes) : '—' },
              { label: 'From', value: returnLeg?.origin || lastStop },
              { label: 'To', value: returnLeg?.destination || originLabel },
              { label: 'Time', value: returnLeg?.departureAt ? `${formatJourneyTime(returnLeg.departureAt)} → ${formatJourneyTime(returnLeg.arrivalAt)}` : '—' },
            ]}
            highlightLabel={returnLeg?.farePerPersonINR ? 'Fare / Person' : 'Leg status'}
            highlightValue={returnLeg?.farePerPersonINR ? formatCurrency(returnLeg.farePerPersonINR) : 'Logged'}
            highlightSub={returnLeg?.fareType && returnLeg.fareType !== 'unavailable' ? `${returnLeg.fareType} fare` : 'End of trip'}
          />

          <TicketStrip
            stubLabel="Finances"
            stubTone="dark"
            fields={[
              { label: 'Planned group budget', value: formatCurrency(groupPreferences.totalGroupBudget) },
              { label: 'Total expenses logged', value: `${formatCurrency(totalSpent)} (${(trip.expenses || []).length} items)` },
              { label: 'vs. Budget', value: groupPreferences.totalGroupBudget > 0 ? (remainingBudget >= 0 ? `${formatCurrency(remainingBudget)} under` : `${formatCurrency(Math.abs(remainingBudget))} over`) : '—' },
              { label: 'Top categories', value: categorySummary.length > 0 ? categorySummary.slice(0, 3).map((c) => `${c.name} (${formatCurrency(c.total)})`).join(' · ') : 'No expenses recorded', span: true },
              { label: 'Settlement status', value: settlements.length === 0 ? 'All settled up' : `${settlements.length} pending transfer${settlements.length === 1 ? '' : 's'}` },
            ]}
            highlightLabel="Avg. / Person"
            highlightValue={formatCurrency(perPersonSpend)}
            highlightSub={`Across ${memberCount} ${memberCount === 1 ? 'traveler' : 'travelers'}`}
          />
        </section>

        {/* Day-by-Day 2-Column Structured Grid */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-bold tracking-[-0.02em] text-ink">
              Day by day
            </h3>
            <span className="text-xs font-semibold text-muted">
              {itinerary.length} {itinerary.length === 1 ? 'day' : 'days'} · {totalStops} {totalStops === 1 ? 'stop' : 'stops'}
            </span>
          </div>

          {itinerary.length === 0 ? (
            <div className="rounded border border-dashed border-line bg-slate-50 px-5 py-8 text-center text-xs text-muted">
              No itinerary stops were saved for this trip.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {itinerary.map((day, idx) => {
                const weekday = getWeekdayLabel(day.date);
                const cleanTitle = cleanDayTitle(day.title, day.day);
                return (
                  <div
                    key={`${day.day}-${day.date || idx}`}
                    className="overflow-hidden rounded border border-slate-300/80 bg-white flex flex-col"
                  >
                    {/* Card Header with circular teal day number */}
                    <div className="flex items-center justify-between gap-3 border-b border-line bg-paper px-4 py-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-action text-xs font-bold text-white">
                          {day.day}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-ink truncate">
                            Day {day.day}{weekday ? ` · ${weekday}` : ''}
                          </p>
                          <p className="text-xs text-muted truncate">{cleanTitle}</p>
                        </div>
                      </div>
                      {day.date && (
                        <span className="shrink-0 text-xs font-semibold text-muted">
                          {formatDate(day.date)}
                        </span>
                      )}
                    </div>

                    {/* Hairline-divided stop rows */}
                    <div className="flex-1 divide-y divide-slate-100 px-4 py-1">
                      {(day.activities || []).length === 0 ? (
                        <p className="py-4 text-xs text-muted text-center">No stops listed for this day.</p>
                      ) : (
                        day.activities.map((activity, actIdx) => (
                          <div
                            key={activity.id || `${day.day}-${actIdx}`}
                            className="grid grid-cols-[76px_1fr] gap-3 py-2.5 text-xs"
                          >
                            <div className="shrink-0">
                              <p className="font-bold text-action">
                                {activity.startTime || activity.slot || 'Stop'}
                              </p>
                              {activity.startTime && activity.slot && (
                                <p className="text-xs text-muted">{activity.slot}</p>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-ink leading-snug">
                                {activity.title}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-2 text-xs text-muted">
                                <span className="truncate">{activity.location || activity.address || ''}</span>
                                <span className="shrink-0 font-medium text-muted">
                                  {[
                                    activity.duration || (activity.visitDurationMinutes > 0 ? formatMinutes(activity.visitDurationMinutes) : ''),
                                    activity.cost > 0 ? formatCurrency(activity.cost) : '',
                                  ].filter(Boolean).join(' · ')}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Food recommendations footer strip */}
                    {day.foodRecommendations?.length > 0 && (
                      <div className="border-t border-line bg-pale px-4 py-2 text-xs text-navy flex items-start gap-2">
                        <Utensils className="h-3.5 w-3.5 shrink-0 mt-0.5 text-navy" />
                        <span className="line-clamp-2">
                          <strong>Dining:</strong> {day.foodRecommendations.map((f) => f.name).join(', ')}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Expense Log & Settlements Table */}
        <section className="space-y-3">
          <h3 className="text-xl font-bold tracking-[-0.02em] text-ink">
            Expense log &amp; settlements
          </h3>

          <div className="grid gap-4 lg:grid-cols-12">
            {/* Compact Expense Table */}
            <div className="min-w-0 lg:col-span-7 overflow-hidden rounded border border-line">
              {(trip.expenses || []).length === 0 ? (
                <p className="px-5 py-6 text-center text-xs text-muted bg-slate-50/50">
                  No shared expenses were logged for this trip.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-paper border-b border-line text-xs font-bold text-muted">
                      <tr>
                        <th className="px-3.5 py-2.5">Item</th>
                        <th className="px-3 py-2.5">Paid by</th>
                        <th className="px-3 py-2.5">Date</th>
                        <th className="px-3.5 py-2.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trip.expenses.map((exp) => (
                        <tr key={exp.id}>
                          <td className="px-3.5 py-2.5">
                            <p className="font-semibold text-ink">{exp.title}</p>
                            <p className="text-xs text-muted">{exp.category}</p>
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">
                            {memberLookup[exp.paidById]?.name || 'Member'}
                          </td>
                          <td className="px-3 py-2.5 text-muted whitespace-nowrap">
                            {exp.date ? formatDate(exp.date) : '—'}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-bold text-ink whitespace-nowrap">
                            {formatCurrency(exp.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Who Owes Whom + Balances */}
            <div className="min-w-0 lg:col-span-5 rounded border border-line bg-paper p-4 space-y-3">
              <div>
                <p className="text-xs font-bold text-muted">
                  Final settlements
                </p>
                {settlements.length === 0 ? (
                  <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    All settled up — no balances owed.
                  </p>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    {settlements.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 rounded border border-line bg-white px-3 py-2 text-xs"
                      >
                        <span className="inline-flex items-center gap-1.5 font-semibold text-ink min-w-0">
                          <span className="truncate">{s.from.name.split(' ')[0]}</span>
                          <ArrowRight className="h-3 w-3 text-muted shrink-0" />
                          <span className="truncate">{s.to.name.split(' ')[0]}</span>
                        </span>
                        <span className="font-bold text-action shrink-0">
                          {formatCurrency(s.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {memberBalances.length > 0 && (
                <div className="border-t border-line pt-3">
                  <p className="text-xs font-bold text-muted mb-2">
                    Member totals
                  </p>
                  <div className="space-y-1.5">
                    {memberBalances.map((m) => (
                      <div key={m.id} className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink truncate pr-2">{m.name}</span>
                        <span className="text-muted shrink-0">
                          Paid <strong className="text-ink">{formatCurrency(m.paid)}</strong> · Share {formatCurrency(m.fairShare)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Bottom 3-Part Briefing Footer: Crew & Prefs, Group votes, Packing */}
        <section className="grid gap-4 md:grid-cols-3 pt-2 border-t border-line">
          {/* Travel crew & Preferences */}
          <div className="min-w-0 rounded-2xl bg-paper p-4 space-y-2.5">
            <h4 className="text-base font-bold text-ink">
              Travelers &amp; preferences ({members.length})
            </h4>
            <div className="space-y-2.5">
              {members.map((member) => (
                <div key={member.id} className="rounded border border-line bg-white p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <MemberAvatar name={member.name} color={member.avatarColor} size="xs" />
                      <span className="font-bold text-ink truncate">{member.name}</span>
                    </div>
                    <span className="text-xs font-semibold text-action shrink-0">
                      {member.role === 'Organizer' ? 'Organizer' : 'Member'}
                    </span>
                  </div>
                  {member.preferencesSubmitted && (
                    <p className="mt-1.5 text-xs text-muted line-clamp-2">
                      {formatCurrency(member.budget)} · {member.vibe}
                      {member.interests?.length ? ` · ${member.interests.slice(0, 3).join(', ')}` : ''}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Group Voting Highlights */}
          <div className="min-w-0 rounded-2xl bg-paper p-4 space-y-2.5">
            <h4 className="text-base font-bold text-ink">
              Group votes ({votingPlaces.length})
            </h4>
            {votingPlaces.length === 0 ? (
              <p className="text-xs text-muted">No voted places recorded.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {votingPlaces.slice(0, 5).map((place, index) => (
                  <li key={place.id} className="flex items-center justify-between gap-2 rounded border border-line bg-white px-3 py-2">
                    <span className="flex items-center gap-1.5 min-w-0 font-semibold text-ink">
                      {index === 0 && place.likes > 0 && (
                        <Trophy className="h-3.5 w-3.5 shrink-0 text-navy" />
                      )}
                      <span className="truncate">{place.name}</span>
                    </span>
                    <span className="text-xs text-muted shrink-0">
                      {place.likes}↑ {place.dislikes}↓
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Packing Summary */}
          <div className="min-w-0 rounded-2xl bg-paper p-4 space-y-2.5">
            <h4 className="text-base font-bold text-ink">
              Packing recap ({packingPct}%)
            </h4>
            {packingList.length === 0 ? (
              <p className="text-xs text-muted">No packing checklist saved.</p>
            ) : (
              <>
                <div className="h-2 w-full overflow-hidden bg-slate-200">
                  <div className="h-full bg-action" style={{ width: `${packingPct}%` }} />
                </div>
                <p className="text-xs text-muted">
                  {packedCount} of {packingList.length} items packed
                </p>
                <div className="space-y-1 text-xs">
                  {packingByCategory.map(([cat, stats]) => (
                    <div key={cat} className="flex items-center justify-between rounded bg-white px-2.5 py-1.5 border border-line/60">
                      <span className="text-slate-600 truncate pr-2">{cat}</span>
                      <span className="font-semibold text-ink shrink-0">
                        {stats.packed}/{stats.total}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

        {/* Subtle dossier footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line text-xs font-medium text-muted">
          <span>Kept by Wanderly</span>
          <span>Ref: {String(trip.id || '').slice(-8).toUpperCase()}</span>
        </footer>
      </article>
    </div>
  );
}
