import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MoreHorizontal, Pencil, RefreshCw, Share2 } from 'lucide-react';
import Button from '../../components/Button';
import SmartImage from '../../components/SmartImage';
import StatusMark from '../../components/StatusMark';
import { MemberAvatarGroup } from '../../components/MemberAvatar';
import { useScene } from '../../hooks/useScene';
import { formatCurrency, formatDateRange, getTripDurationDays } from '../../utils/formatters';

function MoreMenu({ items }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      rootRef.current?.querySelector('button')?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="More trip actions"
        onClick={() => setOpen((value) => !value)}
        className="tap inline-flex h-11 w-11 items-center justify-center rounded border border-slate-300 bg-white text-ink hover:border-navy"
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>
      {open && (
        <div
          role="menu"
          className="menu-pop absolute left-0 top-full z-30 mt-1.5 w-56 overflow-hidden rounded-xl bg-white shadow-overlay sm:left-auto sm:right-0"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className={`block w-full border-b border-line px-4 py-3 text-left text-sm font-medium last:border-b-0 ${
                item.danger ? 'text-rose-700 hover:bg-rose-50' : 'text-ink hover:bg-wash'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The same header on every tab, so switching tabs never moves the page. */
export default function TripHeader({ trip, groupPreferences, isOrganizer, onShare, onEdit, onReplan, onArchive, onDelete }) {
  const root = useRef(null);
  const picture = useRef(null);
  useScene(root, ({ view, x }) => {
    picture.current.style.transform = `translate3d(${x * -6}px, ${(view - 0.6) * 16}%, 0) scale(1.04)`;
  });

  const memberCount = trip.members?.length || 0;
  const days = getTripDurationDays(trip.startDate, trip.endDate);
  const moreItems = [
    isOrganizer && trip.status !== 'Draft' && { label: 'Mark as completed', onSelect: onArchive },
    isOrganizer && { label: 'Delete trip', onSelect: onDelete, danger: true },
  ].filter(Boolean);

  const facts = [
    [`${days} ${days === 1 ? 'day' : 'days'}`, formatDateRange(trip.startDate, trip.endDate)],
    ['Group budget', formatCurrency(groupPreferences.totalGroupBudget)],
    ['Preferences in', `${groupPreferences.submittedCount} of ${memberCount}`],
  ];

  return (
    <header ref={root}>
      <div className="relative isolate overflow-hidden rounded-3xl bg-navy text-white">
        <div ref={picture} aria-hidden="true" className="absolute inset-x-0 -inset-y-[12%] will-change-transform">
          <SmartImage src={trip.coverImage} alt="" eager className="h-full w-full object-cover" />
        </div>
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,33,56,0.34),rgba(15,33,56,0.3)_34%,rgba(15,33,56,0.86))]" />

        <div className="relative flex min-h-[21rem] flex-col p-5 pb-16 sm:min-h-[25rem] sm:p-9 sm:pb-20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/trips" className="tap inline-flex h-11 items-center gap-2 rounded bg-white px-4 text-sm font-semibold text-ink hover:bg-pale">
              <ArrowLeft className="h-4 w-4" />
              Trips
            </Link>
            <MemberAvatarGroup members={trip.members || []} max={5} size="sm" />
          </div>

          <div className="mt-auto pt-10">
            <h1 className="max-w-[18ch] text-[clamp(2.25rem,6vw,5rem)] font-bold leading-[0.96] tracking-[-0.045em] [overflow-wrap:anywhere]">
              {trip.name}
            </h1>
            <p className="mt-3 text-lg sm:text-xl">{trip.destination}</p>
            {trip.description && <p className="mt-1.5 max-w-2xl text-base leading-relaxed text-white/90">{trip.description}</p>}
          </div>
        </div>
      </div>

      {/* Stands in front of the photograph's lower edge. */}
      <div className="relative z-10 mx-3 -mt-10 flex flex-col gap-x-8 gap-y-4 rounded-2xl bg-white p-4 shadow-card sm:mx-9 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
        <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-10">
          <div>
            <dt className="text-sm text-muted">Status</dt>
            <dd className="mt-0.5"><StatusMark status={trip.status} className="!text-base" /></dd>
          </div>
          {facts.map(([term, detail]) => (
            <div key={term} className="min-w-0">
              <dt className="text-sm text-muted">{term}</dt>
              <dd className="tnum mt-0.5 text-base font-semibold leading-snug text-ink">{detail}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center gap-2">
          {onReplan && (
            <Button onClick={onReplan} iconLeft={<RefreshCw className="h-4 w-4" />}>
              Replan
            </Button>
          )}
          {isOrganizer && (
            <Button variant="outline" onClick={onEdit} iconLeft={<Pencil className="h-4 w-4" />}>
              Edit
            </Button>
          )}
          <Button variant="outline" onClick={onShare} iconLeft={<Share2 className="h-4 w-4" />}>
            Share
          </Button>
          {moreItems.length > 0 && <MoreMenu items={moreItems} />}
        </div>
      </div>
    </header>
  );
}
