import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ThumbsDown, ThumbsUp } from 'lucide-react';
import MemberAvatar from '../../components/MemberAvatar';
import { useReveal } from '../../hooks/useReveal';
import { formatCurrency } from '../../utils/formatters';
import { calculateExpenseSplits } from '../../utils/splitCalculator';
import { useScene } from '../../hooks/useScene';
import { PHOTOS, photo } from './scenery';

/* One example trip, reused by every fragment so the numbers agree with each other. */
const CREW = [
  { id: 'asha', name: 'Asha', avatarColor: '#123B63', budget: 24000 },
  { id: 'dev', name: 'Dev', avatarColor: '#3072B5', budget: 18000 },
  { id: 'meera', name: 'Meera', avatarColor: '#4C7FA8', budget: 21000 },
  { id: 'kabir', name: 'Kabir', avatarColor: '#087E8B', budget: 15000 },
];

const EXPENSES = [
  { id: 'e1', title: 'Homestay, two nights', amount: 9600, paidById: 'asha' },
  { id: 'e2', title: 'Shared taxi to Dawki', amount: 3200, paidById: 'dev' },
  { id: 'e3', title: 'Dinner at the market', amount: 1840, paidById: 'meera' },
];

const PLACES = [
  { id: 'roots', name: 'Double Decker Root Bridge', likes: 3, dislikes: 0 },
  { id: 'dawki', name: 'Dawki River boats', likes: 2, dislikes: 1 },
  { id: 'falls', name: 'Nohkalikai Falls', likes: 2, dislikes: 0 },
];

const DAYS = [
  {
    day: 1,
    title: 'Shillong',
    stops: [
      ['09:30', "Ward's Lake", '1 hr'],
      ['11:15', 'Don Bosco Museum', '2 hr'],
      ['16:00', 'Police Bazaar', '2 hr'],
    ],
  },
  {
    day: 2,
    title: 'Cherrapunji',
    stops: [
      ['07:30', 'Drive to Tyrna village', '2 hr'],
      ['10:00', 'Double Decker Root Bridge', '4 hr'],
      ['16:30', 'Nohkalikai Falls', '1 hr'],
    ],
  },
];

function BudgetFragment() {
  const [shown, setShown] = useState(false);
  const ref = useReveal({ onReveal: () => setShown(true) });
  const max = Math.max(...CREW.map((person) => person.budget));
  const limit = Math.min(...CREW.map((person) => person.budget));

  return (
    <div ref={ref}>
      <ul className="space-y-3">
        {CREW.map((person, index) => (
          <li key={person.id} className="grid grid-cols-[4rem_1fr_4.75rem] items-center gap-3 text-base">
            <span className="font-medium">{person.name}</span>
            <span className="h-6 overflow-hidden rounded-md">
              <span
                className="block h-full origin-left rounded-md bg-blue transition-transform duration-700 ease-out"
                style={{
                  width: `${(person.budget / max) * 100}%`,
                  transform: shown ? 'none' : 'scaleX(0.02)',
                  transitionDelay: `${[80, 150, 205, 245][index]}ms`,
                  backgroundColor: person.avatarColor,
                }}
              />
            </span>
            <span className="tnum text-right font-semibold">{formatCurrency(person.budget)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
        <span className="text-base text-muted">The plan is built to fit</span>
        <span className="tnum text-3xl font-bold tracking-[-0.03em]">{formatCurrency(limit)}</span>
      </p>
    </div>
  );
}

function VoteFragment() {
  const [votes, setVotes] = useState({});
  const rows = useRef(new Map());
  const positions = useRef(new Map());

  const ranked = useMemo(
    () =>
      PLACES.map((place) => ({
        ...place,
        likes: place.likes + (votes[place.id] === 'like' ? 1 : 0),
        dislikes: place.dislikes + (votes[place.id] === 'dislike' ? 1 : 0),
      })).sort((a, b) => b.likes - b.dislikes - (a.likes - a.dislikes)),
    [votes]
  );

  // FLIP: rows travel to their new rank instead of jumping.
  useLayoutEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rows.current.forEach((element, id) => {
      if (!element) return;
      const top = element.offsetTop;
      const before = positions.current.get(id);
      positions.current.set(id, top);
      if (before === undefined || before === top || still) return;
      element.animate([{ transform: `translateY(${before - top}px)` }, { transform: 'none' }], {
        duration: 320,
        easing: 'cubic-bezier(0.77, 0, 0.175, 1)',
      });
    });
  }, [ranked]);

  const vote = (id, value) =>
    setVotes((previous) => ({ ...previous, [id]: previous[id] === value ? undefined : value }));

  return (
    <ol className="relative border-t border-line">
      {ranked.map((place, index) => (
        <li
          key={place.id}
          ref={(element) => rows.current.set(place.id, element)}
          className="flex items-center gap-4 border-b border-line bg-white py-3"
        >
          <span className="tnum w-6 text-2xl font-bold tracking-[-0.03em] text-action">{index + 1}</span>
          <span className="min-w-0 flex-1 text-base font-medium leading-snug">{place.name}</span>
          <span className="flex shrink-0 gap-1.5">
            {[
              ['like', ThumbsUp, place.likes, `Vote yes for ${place.name}`],
              ['dislike', ThumbsDown, place.dislikes, `Pass on ${place.name}`],
            ].map(([value, Icon, count, label]) => {
              const active = votes[place.id] === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${label}, ${count} votes`}
                  onClick={() => vote(place.id, value)}
                  className={`tap tnum flex h-11 min-w-[3.25rem] items-center justify-center gap-1.5 rounded border text-[15px] font-semibold ${
                    active
                      ? 'border-action bg-action text-white'
                      : 'border-slate-300 bg-white text-ink hover:border-navy'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={2} />
                  {count}
                </button>
              );
            })}
          </span>
        </li>
      ))}
    </ol>
  );
}

function DayFragment() {
  const [day, setDay] = useState(2);
  const current = DAYS.find((item) => item.day === day);
  return (
    <div>
      <div className="flex gap-6 border-b border-line" role="group" aria-label="Example days">
        {DAYS.map((item) => (
          <button
            key={item.day}
            type="button"
            aria-pressed={item.day === day}
            onClick={() => setDay(item.day)}
            className={`-mb-px min-h-11 border-b-2 text-base font-semibold transition-colors ${
              item.day === day
                ? 'border-action text-ink'
                : 'border-transparent text-muted hover:text-action'
            }`}
          >
            Day {item.day}
          </button>
        ))}
      </div>
      <ol key={day} className="tab-enter">
        {current.stops.map(([time, place, length]) => (
          <li
            key={time}
            className="grid grid-cols-[4.5rem_1fr_auto] items-baseline gap-3 border-b border-line py-3.5"
          >
            <span className="tnum text-xl font-bold tracking-[-0.02em]">{time}</span>
            <span className="text-base font-medium leading-snug">{place}</span>
            <span className="text-[15px] text-muted">{length}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function SettleFragment() {
  const { settlements, totalSpent } = useMemo(() => calculateExpenseSplits(CREW, EXPENSES), []);
  return (
    <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      <div>
        <ul className="border-t border-line text-base">
          {EXPENSES.map((expense) => (
            <li key={expense.id} className="flex justify-between gap-3 border-b border-line py-2.5">
              <span>{expense.title}</span>
              <span className="tnum font-semibold">{formatCurrency(expense.amount)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between gap-3 pt-2.5 text-base">
          <span className="text-muted">Spent</span>
          <span className="tnum font-bold">{formatCurrency(totalSpent)}</span>
        </p>
      </div>
      <ul className="border-t border-line">
        {settlements.map((item) => (
          <li key={item.id} className="flex items-center gap-2 border-b border-line py-2 text-base">
            <MemberAvatar name={item.from.name} color={item.from.avatarColor} size="xs" />
            <span className="font-medium">{item.from.name}</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-label="pays" />
            <span className="font-medium">{item.to.name}</span>
            <span className="tnum ml-auto font-bold text-action">{formatCurrency(item.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const CARDS = [
  {
    id: 'cost',
    title: 'Agree what it costs',
    text: 'Everyone enters what they are comfortable spending. The plan fits the lowest number, so nobody has to say it out loud.',
    photo: PHOTOS.backwater,
    alt: 'Rowing past houseboats on the Kerala backwaters',
    note: ['4 of 4', 'budgets are in'],
    Demo: BudgetFragment,
  },
  {
    id: 'where',
    title: 'Vote on where to go',
    text: 'Anyone can suggest a place. Vote yes or pass, and the list keeps itself in order.',
    photo: PHOTOS.windPalace,
    alt: 'Decorated horses outside the Hawa Mahal in Jaipur',
    note: ['3 to 0', 'for the root bridge'],
    Demo: VoteFragment,
  },
  {
    id: 'when',
    title: 'Plan every day',
    text: 'A timed plan for each day with the travel between stops worked out. Replan one day without touching the rest.',
    photo: PHOTOS.hillTown,
    alt: 'A hill town under low cloud',
    note: ['07:30', 'leave for Cherrapunji'],
    Demo: DayFragment,
  },
  {
    id: 'settle',
    title: 'Come home even',
    text: 'Log what you pay along the way. Wanderly works out the fewest transfers that settle it.',
    photo: PHOTOS.beachHuts,
    alt: 'Painted beach huts under palms in Goa',
    note: ['3', 'transfers to settle up'],
    Demo: SettleFragment,
  },
];

/** Four parts of a trip as cards that stack over each other, each with the real interface in it. */
export default function TripStack() {
  const root = useRef(null);
  const cards = useRef([]);

  useScene(root, ({ p, vw, x, y }) => {
    const stacked = vw >= 1024;
    const at = p * CARDS.length;
    cards.current.forEach((card, index) => {
      if (!card) return;
      const buried = stacked && index < CARDS.length - 1 ? Math.min(2, Math.max(0, at - index - 0.15)) : 0;
      card.style.transform = buried ? `scale(${1 - buried * 0.045})` : '';
      const picture = card.querySelector('[data-pan]');
      const note = card.querySelector('[data-note]');
      const drift = stacked ? Math.max(-1, Math.min(1, at - index)) : 0;
      picture.style.transform = `translate3d(${x * -10}px, ${drift * -5}%, 0) scale(1.14)`;
      note.style.transform = `translate3d(${x * 16}px, ${y * 10 + drift * -26}px, 0)`;
    });
  });

  return (
    <section id="how-it-works" className="bg-paper pb-24 pt-20 sm:pb-32 sm:pt-28">
      <div className="frame">
        <h2 className="max-w-[13ch] text-[clamp(2.4rem,6.4vw,5.5rem)] font-bold leading-[0.98] tracking-[-0.04em] text-ink">
          How a trip comes together
        </h2>
        <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-muted">
          An example trip to Meghalaya with Asha, Dev, Meera and Kabir. The cards work, so try a vote
          or switch the day.
        </p>

        <div ref={root} className="mt-12 space-y-6 sm:mt-16 lg:space-y-[24svh]">
          {CARDS.map(({ id, title, text, photo: picture, alt, note, Demo }, index) => (
            <div key={id} className="lg:sticky" style={{ top: `calc(5.75rem + ${index * 14}px)` }}>
              <article
                ref={(element) => {
                  cards.current[index] = element;
                }}
                className="grid origin-top overflow-hidden rounded-3xl bg-white shadow-card will-change-transform lg:h-[min(40rem,calc(100svh-9.5rem))] lg:grid-cols-2"
              >
                <div className="flex flex-col justify-center p-6 sm:p-10 xl:p-14">
                  <h3 className="text-[clamp(1.75rem,3.2vw,2.75rem)] font-bold leading-[1.04] tracking-[-0.035em] text-ink">{title}</h3>
                  <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-muted sm:text-lg">{text}</p>
                  <div className="mt-7"><Demo /></div>
                </div>
                <div className="relative order-first aspect-[16/10] overflow-hidden bg-pale lg:order-none lg:aspect-auto">
                  <img data-pan src={photo(picture, 1200)} alt={alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover will-change-transform" />
                  <p data-note className="absolute bottom-5 left-5 rounded-2xl bg-white px-5 py-3.5 text-ink shadow-float will-change-transform sm:bottom-8 sm:left-8">
                    <span className="tnum block text-2xl font-bold tracking-[-0.03em] sm:text-3xl">{note[0]}</span>
                    <span className="text-sm text-muted sm:text-base">{note[1]}</span>
                  </p>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
