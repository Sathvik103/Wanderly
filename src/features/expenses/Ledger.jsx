import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import MemberAvatar from '../../components/MemberAvatar';
import { categoryOf } from '../../components/category';
import { formatCurrency } from '../../utils/formatters';
import { firstName, isMe, localDay } from '../../utils/tripInsights';

const dayLabel = (iso) => {
  const date = localDay(iso);
  if (!date) return ['No date', ''];
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return [
    date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) }),
    date.toLocaleDateString('en-IN', { weekday: 'long' }),
  ];
};

/** Payments grouped under the day they were made. Each entry carries its `trip`, for names and faces. */
export default function Ledger({ entries, user, showTrip = false, onEdit, onDelete, busyId }) {
  const days = useMemo(() => {
    const groups = new Map();
    [...entries]
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      .forEach((entry) => {
        const key = String(entry.date || '').slice(0, 10);
        groups.set(key, [...(groups.get(key) || []), entry]);
      });
    return [...groups];
  }, [entries]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {days.map(([key, items]) => {
        const [date, weekday] = dayLabel(key);
        return (
          <section key={key || 'undated'}>
            <h4 className="flex items-baseline justify-between gap-4 px-1">
              <span className="tnum text-xl font-bold tracking-[-0.025em]">{date} <span className="ml-1.5 text-base font-normal tracking-normal text-muted">{weekday}</span></span>
              <span className="tnum text-base font-semibold text-muted">{formatCurrency(items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0))}</span>
            </h4>
            <ul className="panel mt-3 divide-y divide-line overflow-hidden">
              {items.map((item) => {
                const members = item.trip.members || [];
                const payer = members.find((member) => member.id === item.paidById);
                const sharers = item.splitAmongIds?.length ? members.filter((member) => item.splitAmongIds.includes(member.id)) : members;
                const mine = sharers.some((member) => isMe(member, user));
                const Icon = categoryOf(item.category).icon;
                return (
                  <li key={`${item.trip.id}-${item.id}`} className="group grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3.5 px-4 py-3.5 max-sm:items-start sm:gap-x-4 sm:px-5 sm:py-4">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-pale text-navy"><Icon className="h-5 w-5" aria-label={item.category} /></span>
                    <div className="min-w-0">
                      <p className="text-base font-semibold leading-snug [overflow-wrap:anywhere]">{item.title}</p>
                      <p className="mt-0.5 text-[15px] leading-snug text-muted">
                        {isMe(payer, user) ? 'You' : firstName(payer?.name)} paid, {sharers.length === 1 ? `for ${isMe(sharers[0], user) ? 'you' : firstName(sharers[0].name)}` : `split ${sharers.length} ways`}
                        {showTrip && <><span className="max-sm:hidden">, </span><Link to={item.trip.status === 'Completed' ? `/trips/${item.trip.id}` : `/trips/${item.trip.id}?tab=expenses`} className="font-medium text-action underline-offset-2 hover:underline max-sm:block max-sm:truncate max-sm:py-1">{item.trip.name}</Link></>}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 max-sm:flex-col max-sm:items-end max-sm:gap-1">
                      <span className="hidden -space-x-0.5 md:flex">
                        {sharers.slice(0, 5).map((member) => <MemberAvatar key={member.id} name={member.name} color={member.avatarColor} size="xs" />)}
                      </span>
                      <span className="tnum text-right sm:min-w-[5.5rem]">
                        <span className="block text-lg font-bold leading-tight tracking-[-0.02em]">{formatCurrency(item.amount)}</span>
                        <span className="text-sm text-muted">{mine ? `${formatCurrency(item.amount / sharers.length)} yours` : 'Not yours'}</span>
                      </span>
                      {onEdit && (
                        <span className="-mr-2 flex max-sm:-mb-2">
                          <button type="button" disabled={busyId === item.id} onClick={() => onEdit(item)} aria-label={`Edit ${item.title}`} className="tap flex h-11 w-11 items-center sm:h-10 sm:w-10 justify-center rounded-full text-muted hover:bg-pale hover:text-action disabled:opacity-40"><Pencil className="h-4 w-4" /></button>
                          <button type="button" disabled={busyId === item.id} onClick={() => onDelete(item)} aria-label={`Delete ${item.title}`} className="tap flex h-11 w-11 items-center sm:h-10 sm:w-10 justify-center rounded-full text-muted hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"><Trash2 className="h-4 w-4" /></button>
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
