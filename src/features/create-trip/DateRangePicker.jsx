import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { nightsBetween, nightsLabel } from './scenes';

const DAY = 86400000;
const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
const toIso = (date) => date.toISOString().slice(0, 10);
const shift = (iso, days) => toIso(new Date(toDate(iso).getTime() + days * DAY));
const monthOf = (iso) => iso.slice(0, 7);
const shiftMonth = (month, by) => {
  const [year, index] = month.split('-').map(Number);
  return toIso(new Date(Date.UTC(year, index - 1 + by, 1))).slice(0, 7);
};
const daysIn = (month) => {
  const [year, index] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index, 0)).getUTCDate();
};
const format = (iso, options) => new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(toDate(iso));
const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** Weeks of a month, Monday first, with blanks before the 1st. */
function weeksOf(month) {
  const first = `${month}-01`;
  const lead = (toDate(first).getUTCDay() + 6) % 7;
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysIn(month) }, (_, day) => shift(first, day))];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

/**
 * One calendar for both dates. The first press sets the day you leave, the second the day you
 * come back. Arrow keys move by day and week, Page Up and Page Down by month.
 */
export default function DateRangePicker({ start, end, min, pick = 'start', onChange, onClose }) {
  const root = useRef(null);
  const visible = window.matchMedia('(min-width: 720px)').matches ? 2 : 1;
  const [picking, setPicking] = useState(pick);
  const initial = (pick === 'end' ? end : start) || min;
  const [cursor, setCursor] = useState(initial < min ? min : initial);
  const [month, setMonth] = useState(monthOf(cursor));
  const [hover, setHover] = useState('');
  const moved = useRef(true);
  const months = useMemo(() => Array.from({ length: visible }, (_, index) => shiftMonth(month, index)), [month, visible]);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    root.current?.querySelector(`[data-day="${cursor}"]`)?.focus();
  }, [cursor, month]);

  useEffect(() => {
    root.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  useEffect(() => {
    const outside = (event) => {
      if (!root.current?.contains(event.target) && !event.target.closest?.('[data-date-trigger]')) onClose(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [onClose]);

  const goTo = (iso) => {
    const next = iso < min ? min : iso;
    moved.current = true;
    setCursor(next);
    if (!months.includes(monthOf(next))) setMonth(monthOf(next) < months[0] ? monthOf(next) : shiftMonth(monthOf(next), 1 - visible));
  };

  const turnPage = (by) => {
    const next = shiftMonth(month, by);
    if (next < monthOf(min)) return;
    setMonth(next);
    const first = `${next}-01`;
    setCursor(first < min ? min : first);
  };

  const handleKey = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose(true);
      return;
    }
    if (!event.target.dataset?.day) return;
    const weekday = (toDate(cursor).getUTCDay() + 6) % 7;
    const sameDay = (by) => {
      const next = shiftMonth(monthOf(cursor), by);
      return `${next}-${String(Math.min(Number(cursor.slice(8)), daysIn(next))).padStart(2, '0')}`;
    };
    const moves = {
      ArrowLeft: () => shift(cursor, -1),
      ArrowRight: () => shift(cursor, 1),
      ArrowUp: () => shift(cursor, -7),
      ArrowDown: () => shift(cursor, 7),
      Home: () => shift(cursor, -weekday),
      End: () => shift(cursor, 6 - weekday),
      PageUp: () => sameDay(-1),
      PageDown: () => sameDay(1),
    };
    if (!moves[event.key]) return;
    event.preventDefault();
    goTo(moves[event.key]());
  };

  const choose = (day) => {
    setCursor(day);
    if (picking === 'start' || day < start) {
      onChange(day, end < day ? day : end);
      setPicking('end');
      return;
    }
    onChange(start, day);
    onClose(true);
  };

  // While the return day is being chosen, the length follows the pointer or the keyboard.
  const until = picking === 'end' && hover && hover >= start ? hover : end;

  return (
    <div
      ref={root}
      role="dialog"
      aria-label="Trip dates"
      onKeyDown={handleKey}
      onBlur={(event) => {
        if (event.relatedTarget && !root.current.contains(event.relatedTarget) && !event.relatedTarget.closest('[data-date-trigger]')) onClose(false);
      }}
      className="ct-calendar"
    >
      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="text-base font-semibold text-ink">
          {picking === 'start' ? 'Which day do you leave?' : 'And which day are you back?'}
        </p>
        <div className="flex gap-1">
          <button type="button" aria-label="Earlier month" disabled={month <= monthOf(min)} onClick={() => turnPage(-1)} className="ct-round"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" aria-label="Later month" onClick={() => turnPage(1)} className="ct-round"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>

      <div className="mt-4 flex gap-8" onPointerLeave={() => setHover('')}>
        {months.map((item) => (
          <div key={item} role="grid" aria-label={format(`${item}-01`, { month: 'long', year: 'numeric' })} className="min-w-0 flex-1">
            <p aria-hidden="true" className="mb-2 text-[15px] font-bold text-ink">{format(`${item}-01`, { month: 'long', year: 'numeric' })}</p>
            <div aria-hidden="true" className="ct-week text-[13px] font-medium text-muted">{WEEK.map((day) => <span key={day} className="py-1 text-center">{day}</span>)}</div>
            {weeksOf(item).map((week, index) => (
              <div role="row" key={index} className="ct-week">
                {week.map((day, cell) => {
                  if (!day) return <span key={cell} role="gridcell" />;
                  const edge = day === start || day === until;
                  const inside = day > start && day < until;
                  return (
                    <span key={day} role="gridcell" aria-selected={edge || inside} className={`ct-cell ${inside ? 'is-inside' : ''} ${day === start && until > start ? 'is-first' : ''} ${day === until && until > start ? 'is-last' : ''}`}>
                      <button
                        type="button"
                        data-day={day}
                        disabled={day < min}
                        tabIndex={day === cursor ? 0 : -1}
                        aria-label={`${format(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${day === start ? ', leaving' : ''}${day === end ? ', coming back' : ''}`}
                        onClick={() => choose(day)}
                        onFocus={() => setHover(day)}
                        onPointerEnter={() => setHover(day)}
                        className={`ct-day tnum ${edge ? 'is-edge' : ''}`}
                      >
                        {Number(day.slice(8))}
                      </button>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <p className="tnum text-base text-ink">
          <strong>{nightsLabel(nightsBetween(start, until))}</strong>
          <span className="text-muted">, {format(start, { day: 'numeric', month: 'short' })} to {format(until, { day: 'numeric', month: 'short' })}</span>
        </p>
        <button type="button" onClick={() => onClose(true)} className="tap rounded px-4 py-2.5 text-[15px] font-semibold text-action hover:bg-wash">Done</button>
      </div>
    </div>
  );
}
