import React, { useCallback, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import DateRangePicker from './DateRangePicker';
import { nightsBetween, nightsLabel, shortDate } from './scenes';

const MAX_MEMBERS = 30;

/** A gap in the sentence. On phones it becomes an ordinary labelled field. */
function Blank({ id, label, error, className = '', children }) {
  return (
    <span className={`ct-blank ${error ? 'has-error' : ''} ${className}`}>
      <label htmlFor={id} className="ct-label">{label}</label>
      {children}
      {error && <span id={`${id}-error`} role="alert" className="ct-error">{error}</span>}
    </span>
  );
}

/** Text that is as wide as what is written in it. */
function Write({ id, value, placeholder, error, onChange, onEnter, ...rest }) {
  return (
    <span className="ct-write" data-text={value || placeholder}>
      <input
        id={id}
        type="text"
        size="1"
        value={value}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            onEnter();
          }
        }}
        {...rest}
      />
    </span>
  );
}

const Say = ({ children }) => <span className="ct-say">{children}</span>;

/** The first step, written as one sentence. */
export default function TripSentence({ form, errors, today, onChange, onSubmit }) {
  const [open, setOpen] = useState('');
  const triggers = useRef({});
  const lastOpen = useRef('');
  const members = Number(form.memberCount) || 0;
  const thisYear = today.slice(0, 4);
  const day = (iso) => shortDate(iso, Boolean(iso) && iso.slice(0, 4) !== thisYear);

  const toggle = (which) => {
    lastOpen.current = which;
    setOpen((current) => (current === which ? '' : which));
  };
  const close = useCallback((refocus) => {
    setOpen('');
    if (refocus) triggers.current[lastOpen.current]?.focus();
  }, []);

  const dateButton = (which, label, iso, error) => (
    <button
      ref={(node) => { triggers.current[which] = node; }}
      id={`trip-${which}`}
      type="button"
      data-date-trigger
      aria-haspopup="dialog"
      aria-expanded={open === which}
      aria-label={`${label}: ${iso ? shortDate(iso, true) : 'not chosen'}. Change dates`}
      aria-describedby={error ? `trip-${which}-error` : undefined}
      onClick={() => toggle(which)}
      className="ct-date tnum"
    >
      {iso ? day(iso) : 'a day'}
    </button>
  );

  return (
    <div role="group" aria-label="Trip basics" className="ct-sentence">
      <Say>We’re calling it </Say>
      <span className="ct-keep">
        <Blank id="trip-name" label="Trip name" error={errors.name}>
          <Write id="trip-name" value={form.name} placeholder="our trip name" error={errors.name} autoComplete="off" onEnter={onSubmit} onChange={(name) => onChange({ name })} />
        </Blank>
        <Say>.</Say>
      </span>{' '}
      <Blank id="trip-members" label="Number of members" error={errors.memberCount} className="is-members">
        <span className="ct-stepper">
          <button type="button" aria-label="One traveller fewer" disabled={members <= 1} onClick={() => onChange({ memberCount: Math.max(1, members - 1) })}><Minus strokeWidth={2.5} /></button>
          <input
            id="trip-members"
            type="number"
            inputMode="numeric"
            min="1"
            max={MAX_MEMBERS}
            value={form.memberCount || ''}
            aria-invalid={Boolean(errors.memberCount)}
            aria-describedby={errors.memberCount ? 'trip-members-error' : undefined}
            onChange={(event) => onChange({ memberCount: Math.min(MAX_MEMBERS, Number(event.target.value)) })}
            className="tnum"
          />
          <button type="button" aria-label="One traveller more" disabled={members >= MAX_MEMBERS} onClick={() => onChange({ memberCount: Math.min(MAX_MEMBERS, members + 1) })}><Plus strokeWidth={2.5} /></button>
        </span>
      </Blank>
      <Say> of us {members === 1 ? 'is' : 'are'} leaving </Say>
      <Blank id="trip-from" label="Starting location" error={errors.startingLocation}>
        <Write id="trip-from" value={form.startingLocation || ''} placeholder="our city" error={errors.startingLocation} autoComplete="off" onEnter={onSubmit} onChange={(startingLocation) => onChange({ startingLocation })} />
      </Blank>
      <Say> for </Say>
      <span className="ct-keep">
        <Blank id="trip-to" label="Destination" error={errors.destination}>
          <Write id="trip-to" value={form.destination} placeholder="somewhere good" error={errors.destination} autoComplete="off" onEnter={onSubmit} onChange={(destination) => onChange({ destination })} />
        </Blank>
        <Say>,</Say>
      </span>
      <Say> from </Say>
      <Blank id="trip-start" label="Leaving" error={errors.startDate} className="is-half">{dateButton('start', 'Leaving', form.startDate, errors.startDate)}</Blank>
      <Say> to </Say>
      <span className="ct-keep is-half">
        <Blank id="trip-end" label="Coming back" error={errors.endDate}>{dateButton('end', 'Coming back', form.endDate, errors.endDate)}</Blank>
        <Say>.</Say>
      </span>{' '}
      <output className="ct-nights tnum">{nightsLabel(nightsBetween(form.startDate, form.endDate))}</output>

      {open && (
        <DateRangePicker
          key={open}
          start={form.startDate || today}
          end={form.endDate || form.startDate || today}
          min={today}
          pick={open}
          onChange={(startDate, endDate) => onChange({ startDate, endDate })}
          onClose={close}
        />
      )}
    </div>
  );
}
