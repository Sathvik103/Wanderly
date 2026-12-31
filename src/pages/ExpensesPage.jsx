import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  History,
  Receipt,
  Search,
  Wallet,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import DashboardLayout from '../layouts/DashboardLayout';
import BudgetCard from '../components/BudgetCard';
import EmptyState from '../components/EmptyState';
import MemberAvatar from '../components/MemberAvatar';
import { useTrips } from '../context/TripContext';
import { formatCurrency, formatDate, formatDateRange } from '../utils/formatters';

const FILTERS = [
  { id: 'all', label: 'All trips' },
  { id: 'current', label: 'Current trips' },
  { id: 'previous', label: 'Previous trips' },
];

function expenseDateValue(date) {
  if (!date) return 0;
  const timestamp = new Date(`${String(date).slice(0, 10)}T00:00:00Z`).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function sumAmounts(expenses) {
  return expenses.reduce((total, expense) => total + (Number(expense.amount) || 0), 0);
}

function getTripExpensesPath(trip) {
  return trip.status === 'Completed'
    ? `/trips/${trip.id}`
    : `/trips/${trip.id}?tab=expenses`;
}

export default function ExpensesPage() {
  const { trips, tripsLoading, tripsInitialized, tripsError } = useTrips();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const allExpenses = useMemo(
    () => trips.flatMap((trip) => (trip.expenses || []).map((expense) => {
      const payer = (trip.members || []).find((member) => member.id === expense.paidById);
      return {
        ...expense,
        tripId: trip.id,
        trip,
        payerName: payer?.name || 'Trip member',
        payerColor: payer?.avatarColor,
        tripStatus: trip.status === 'Completed' ? 'previous' : 'current',
      };
    })),
    [trips]
  );

  const currentExpenses = useMemo(
    () => allExpenses.filter((expense) => expense.tripStatus === 'current'),
    [allExpenses]
  );
  const previousExpenses = useMemo(
    () => allExpenses.filter((expense) => expense.tripStatus === 'previous'),
    [allExpenses]
  );

  const visibleExpenses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return allExpenses
      .filter((expense) => activeFilter === 'all' || expense.tripStatus === activeFilter)
      .filter((expense) => {
        if (!normalizedQuery) return true;
        return [
          expense.title,
          expense.category,
          expense.payerName,
          expense.trip.name,
          expense.trip.destination,
        ].some((value) => String(value || '').toLowerCase().includes(normalizedQuery));
      })
      .sort((left, right) => expenseDateValue(right.date) - expenseDateValue(left.date));
  }, [activeFilter, allExpenses, query]);

  const tripGroups = useMemo(() => {
    const groups = new Map();
    visibleExpenses.forEach((expense) => {
      const group = groups.get(expense.tripId) || {
        trip: expense.trip,
        expenses: [],
      };
      group.expenses.push(expense);
      groups.set(expense.tripId, group);
    });
    return Array.from(groups.values());
  }, [visibleExpenses]);

  const firstTrip = trips.find((trip) => trip.status !== 'Completed') || trips[0];
  const emptyAction = firstTrip
    ? {
        label: 'Open a trip',
        onAction: () => navigate(getTripExpensesPath(firstTrip)),
      }
    : {
        label: 'Create a trip',
        onAction: () => navigate('/trips/new'),
      };

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-7">
        <PageHeader
          title="Expenses"
          description="See every expense across your current and previous trips."
          actions={<Button to="/trips" variant="outline" iconLeft={<CalendarDays className="h-4 w-4" />}>Browse trips</Button>}
        />

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Expense totals">
          <BudgetCard
            label="All trip expenses"
            value={formatCurrency(sumAmounts(allExpenses))}
            subtext={`${allExpenses.length} items across ${trips.length} trips`}
            icon={Receipt}
            tone="teal"
          />
          <BudgetCard
            label="Current trips"
            value={formatCurrency(sumAmounts(currentExpenses))}
            subtext={`${currentExpenses.length} expense items`}
            icon={Wallet}
            tone="sky"
          />
          <BudgetCard
            label="Previous trips"
            value={formatCurrency(sumAmounts(previousExpenses))}
            subtext={`${previousExpenses.length} expense items`}
            icon={History}
            tone="navy"
          />
        </section>

        <section className="space-y-4">
          <div className="flex flex-col gap-4 panel p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-ink">Expense history</h2>
              <p className="mt-1 text-xs text-muted">
                Review spending by trip, payer, category, and date.
              </p>
            </div>
            <div className="relative w-full sm:max-w-[340px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search expenses or trips..."
                aria-label="Search expenses or trips"
                className="field pl-10 pr-4"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto rounded border border-line bg-white p-1.5">
              {FILTERS.map((filter) => {
                const count = filter.id === 'all'
                  ? allExpenses.length
                  : filter.id === 'current'
                    ? currentExpenses.length
                    : previousExpenses.length;
                const selected = activeFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setActiveFilter(filter.id)}
                    className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                      selected
                        ? 'bg-action text-white'
                        : 'text-muted hover:bg-paper hover:text-action'
                    }`}
                  >
                    {filter.label} ({count})
                  </button>
                );
              })}
            </div>
            <p className="shrink-0 text-xs font-semibold text-muted">
              {visibleExpenses.length} {visibleExpenses.length === 1 ? 'expense' : 'expenses'}
            </p>
          </div>
        </section>

        {tripsError && (
          <div role="alert" className="rounded border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {tripsError}
          </div>
        )}

        {tripsLoading && !tripsInitialized ? (
          <div className="flex items-center justify-center panel py-16">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-action border-t-transparent" />
          </div>
        ) : tripGroups.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title={allExpenses.length === 0 ? 'No expenses logged yet' : 'No matching expenses'}
            description={
              allExpenses.length === 0
                ? 'Expenses from all your trips will appear here once they are recorded.'
                : 'Try another search or switch between current and previous trips.'
            }
            actionLabel={allExpenses.length === 0 ? emptyAction.label : 'Clear search and filters'}
            onAction={
              allExpenses.length === 0
                ? emptyAction.onAction
                : () => {
                    setQuery('');
                    setActiveFilter('all');
                  }
            }
            className="border-solid border-line bg-white"
          />
        ) : (
          <div className="space-y-5">
            {tripGroups.map(({ trip, expenses }) => (
              <section
                key={trip.id}
                className="overflow-hidden panel"
              >
                <header className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        trip.status === 'Completed'
                          ? 'bg-wash text-navy'
                          : 'bg-teal-50 text-teal'
                      }`}>
                        {trip.status === 'Completed' ? 'Previous trip' : trip.status || 'Current trip'}
                      </span>
                      <span className="text-xs font-medium text-muted">
                        {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'}
                      </span>
                    </div>
                    <h3 className="truncate text-lg font-bold text-ink">
                      {trip.name}
                    </h3>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                      <span>{trip.destination}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3 w-3" />
                        {formatDateRange(trip.startDate, trip.endDate)}
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                    <div className="sm:text-right">
                      <p className="text-xs font-bold text-muted">
                        Listed expenses
                      </p>
                      <p className="mt-0.5 text-xl font-bold text-ink">
                        {formatCurrency(sumAmounts(expenses))}
                      </p>
                    </div>
                    <Link
                      to={getTripExpensesPath(trip)}
                      aria-label={`Open expenses for ${trip.name}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded border border-line bg-white text-action transition-colors hover:bg-paper"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </header>

                <div className="overflow-x-auto border-t border-line">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="bg-paper text-xs font-bold text-muted">
                      <tr>
                        <th className="px-5 py-3.5">Expense</th>
                        <th className="px-4 py-3.5">Category</th>
                        <th className="px-4 py-3.5">Paid by</th>
                        <th className="px-4 py-3.5">Date</th>
                        <th className="px-5 py-3.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {expenses.map((expense) => (
                        <tr key={`${trip.id}:${expense.id}`} className="transition-colors hover:bg-paper">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-ink">{expense.title}</p>
                            <p className="mt-0.5 text-xs text-muted">
                              Split among {expense.splitAmongIds?.length || trip.members?.length || 1}{' '}
                              {(expense.splitAmongIds?.length || trip.members?.length || 1) === 1 ? 'member' : 'members'}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <span className="rounded border border-line bg-white px-2.5 py-1 text-xs font-semibold text-muted">
                              {expense.category || 'Other'}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span className="inline-flex items-center gap-2 whitespace-nowrap text-xs font-medium text-muted">
                              <MemberAvatar name={expense.payerName} color={expense.payerColor} size="xs" />
                              {expense.payerName}
                            </span>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-xs text-muted">
                            {formatDate(expense.date) || 'Date not set'}
                          </td>
                          <td className="px-5 py-4 text-right font-bold text-ink">
                            {formatCurrency(expense.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
