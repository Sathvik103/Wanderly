import React, { useMemo, useState } from 'react';
import { Lock, Plus, Receipt } from 'lucide-react';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import MemberAvatar from '../../components/MemberAvatar';
import Modal from '../../components/Modal';
import { categoryOf } from '../../components/category';
import Ledger from './Ledger';
import SpendByCategory from './SpendByCategory';
import { BalanceChart, Transfers } from './SettleUp';
import { useAuth } from '../../context/AuthContext';
import { EXPENSE_CATEGORIES } from '../../data/mockData';
import { useTrips } from '../../context/TripContext';
import { useToast } from '../../context/ToastContext';
import { calculateExpenseSplits } from '../../utils/splitCalculator';
import { formatCurrency } from '../../utils/formatters';
import { getGroupPreferences } from '../../utils/preferences';
import { getMyMoney } from '../../utils/tripInsights';


export default function TripExpensesTab({ trip, readOnly = false }) {
  const { addExpense, updateExpense, deleteExpense } = useTrips();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [category, setCategory] = useState('');
  const isReadOnly = readOnly || trip.status === 'Completed';

  const makeEmptyForm = () => ({
    title: '',
    category: 'Food & Dining',
    amount: '',
    paidById: trip.members[0]?.id || '',
    splitAmongIds: trip.members.map((m) => m.id),
    date: new Date().toISOString().slice(0, 10),
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [form, setForm] = useState(makeEmptyForm);
  const [error, setError] = useState('');

  const openAddModal = () => {
    setEditingExpenseId('');
    setForm(makeEmptyForm());
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (expense) => {
    setEditingExpenseId(expense.id);
    setForm({
      title: expense.title || '',
      category: expense.category || 'Food & Dining',
      amount: String(expense.amount ?? ''),
      paidById: expense.paidById || trip.members[0]?.id || '',
      splitAmongIds:
        Array.isArray(expense.splitAmongIds) && expense.splitAmongIds.length > 0
          ? expense.splitAmongIds
          : trip.members.map((m) => m.id),
      date: expense.date || new Date().toISOString().slice(0, 10),
    });
    setError('');
    setModalOpen(true);
  };

  const { totalSpent, memberBalances, settlements } = useMemo(
    () => calculateExpenseSplits(trip.members, trip.expenses),
    [trip.members, trip.expenses]
  );

  const memberCount = Math.max(1, trip.members.length);
  const groupPreferences = getGroupPreferences(trip);
  const totalGroupBudget = groupPreferences.totalGroupBudget;
  const remainingBudget = totalGroupBudget - totalSpent;

  const toggleSplitMember = (memberId) => {
    setForm((prev) => {
      const exists = prev.splitAmongIds.includes(memberId);

      const next = exists
        ? prev.splitAmongIds.filter((id) => id !== memberId)
        : [...prev.splitAmongIds, memberId];

      return { ...prev, splitAmongIds: next };
    });
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();

    if (isReadOnly) return;

    const numericAmount = Number(form.amount);

    if (!form.title.trim()) {
      setError('Please enter an expense description.');
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }

    if (!form.paidById) {
      setError('Select who paid for this expense.');
      return;
    }

    if (form.splitAmongIds.length === 0) {
      setError('Select at least one person to split this expense with.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      if (editingExpenseId) {
        await updateExpense(trip.id, editingExpenseId, form);
        showToast(
          `Updated "${form.title.trim()}" (${formatCurrency(numericAmount)})`
        );
      } else {
        await addExpense(trip.id, form);
        showToast(
          `Logged ${formatCurrency(numericAmount)} for "${form.title.trim()}"`
        );
      }

      setForm(makeEmptyForm());
      setEditingExpenseId('');
      setModalOpen(false);
    } catch (saveError) {
      setError(saveError.message || 'Unable to save expense.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (isReadOnly) return;

    setDeletingId(expenseId);

    try {
      await deleteExpense(trip.id, expenseId);
      showToast('Expense removed', 'info');
    } catch (deleteError) {
      showToast(
        deleteError.message || 'Unable to remove expense.',
        'error'
      );
    } finally {
      setDeletingId('');
    }
  };

  const expenses = trip.expenses || [];
  const entries = expenses.map((expense) => ({ ...expense, trip }));
  const money = getMyMoney(trip, user);
  const used = totalGroupBudget > 0 ? Math.round((totalSpent / totalGroupBudget) * 100) : 0;
  const heading = 'text-[1.75rem] font-bold leading-tight tracking-[-0.03em]';
  const facts = [
    ['For each person', formatCurrency(totalSpent / memberCount)],
    [remainingBudget < 0 ? 'Over budget by' : 'Left to spend', totalGroupBudget ? formatCurrency(Math.abs(remainingBudget)) : 'No budget yet'],
    ['You have paid', formatCurrency(money.paid)],
    ['Your share', formatCurrency(money.share)],
  ];

  return (
    <div className="space-y-12">
      <section className="rounded-3xl bg-navy p-5 text-white shadow-card sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-6">
          <div>
            <h2 className="text-lg font-medium text-pale">Spent so far</h2>
            <p className="tnum mt-1 text-[clamp(3.25rem,9vw,7rem)] font-bold leading-[0.88] tracking-[-0.055em]">{formatCurrency(totalSpent)}</p>
          </div>
          {isReadOnly ? (
            <p className="flex items-center gap-2 text-base text-pale"><Lock className="h-4 w-4" /> Closed with the trip</p>
          ) : (
            <Button variant="inverse" size="lg" iconLeft={<Plus className="h-5 w-5" />} onClick={openAddModal}>Add expense</Button>
          )}
        </div>
        {totalGroupBudget > 0 && (
          <div className="mt-9">
            <div role="progressbar" aria-label="Budget used" aria-valuenow={used} aria-valuemin={0} aria-valuemax={100} className="h-5 overflow-hidden rounded-lg bg-white/15">
              <span className={`bar-grow block h-full rounded-lg ${used > 100 ? 'bg-warning' : 'bg-sky'}`} style={{ width: `${Math.min(100, used)}%` }} />
            </div>
            <p className="tnum mt-2.5 flex justify-between text-base text-pale"><span>{used}% used</span><span>{formatCurrency(totalGroupBudget)} together</span></p>
          </div>
        )}
        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-white/20 pt-6 lg:grid-cols-4">
          {facts.map(([term, detail]) => (
            <div key={term}>
              <dt className="text-[15px] text-pale">{term}</dt>
              <dd className="tnum mt-0.5 text-2xl font-bold tracking-[-0.03em]">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      {expenses.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No expenses logged yet"
          description={isReadOnly ? 'No shared expenses were recorded for this completed trip.' : 'Add a hotel, a meal or a taxi and the split is worked out for you.'}
          actionLabel={isReadOnly ? undefined : 'Add first expense'}
          onAction={isReadOnly ? undefined : openAddModal}
        />
      ) : (
        <>
          <div className="grid gap-x-8 gap-y-10 lg:grid-cols-2">
            <section>
              <h3 className={heading}>{settlements.length ? `${settlements.length} ${settlements.length === 1 ? 'payment settles' : 'payments settle'} everything` : 'All square'}</h3>
              <div className="mt-5"><Transfers settlements={settlements} user={user} /></div>
            </section>
            <section>
              <h3 className={heading}>Who is ahead</h3>
              <div className="mt-5"><BalanceChart balances={memberBalances} user={user} /></div>
            </section>
          </div>

          <div className="grid gap-x-10 gap-y-10 lg:grid-cols-[5fr_7fr]">
            <section className="self-start lg:sticky lg:top-36">
              <h3 className={heading}>Where it went</h3>
              <div className="mt-4"><SpendByCategory expenses={expenses} value={category} onChange={setCategory} /></div>
            </section>
            <section>
              <div className="flex items-baseline justify-between gap-4">
                <h3 className={heading}>{category ? categoryOf(category).short : 'Every payment'}</h3>
                {category && <button type="button" onClick={() => setCategory('')} className="min-h-11 text-[15px] font-semibold text-action hover:underline">Show all</button>}
              </div>
              <div className="mt-5">
                <Ledger
                  entries={entries.filter((entry) => !category || (entry.category || 'Other') === category)}
                  user={user}
                  busyId={deletingId}
                  onEdit={isReadOnly ? undefined : openEditModal}
                  onDelete={(item) => handleDeleteExpense(item.id)}
                />
              </div>
            </section>
          </div>
        </>
      )}

      {/* Add / Edit Expense Modal */}
      {!isReadOnly && (
        <Modal
          isOpen={modalOpen}
          onClose={() => !saving && setModalOpen(false)}
          title={
            editingExpenseId
              ? 'Edit group expense'
              : 'Add group expense'
          }
          subtitle="Everyone you pick below shares it equally."
        >
          <form onSubmit={handleSaveExpense} className="space-y-4">
            <div>
              <label className="field-label">
                Expense title
              </label>

              <input
                type="text"
                value={form.title}
                onChange={(e) => {
                  setForm({ ...form, title: e.target.value });
                  setError('');
                }}
                placeholder="e.g., Dinner by the lake"
                className="field"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label">
                  Amount (₹)
                </label>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => {
                    setForm({ ...form, amount: e.target.value });
                    setError('');
                  }}
                  placeholder="1200"
                  className="field"
                />
              </div>

              <div>
                <label className="field-label">
                  Category
                </label>

                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="field"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label">
                  Paid by
                </label>

                <select
                  value={form.paidById}
                  onChange={(e) =>
                    setForm({ ...form, paidById: e.target.value })
                  }
                  className="field"
                >
                  {trip.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label">
                  Date
                </label>

                <input
                  type="date"
                  value={form.date}
                  onChange={(e) =>
                    setForm({ ...form, date: e.target.value })
                  }
                  className="field"
                />
              </div>
            </div>

            <div>
              <label className="field-label mb-2">
                Split equally among
              </label>

              <div className="flex flex-wrap gap-2">
                {trip.members.map((m) => {
                  const checked = form.splitAmongIds.includes(m.id);

                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => toggleSplitMember(m.id)}
                      className={`inline-flex items-center tap min-h-11 gap-2 rounded px-3.5 text-[15px] font-medium ${
                        checked
                          ? 'bg-action text-white'
                          : 'bg-wash text-muted'
                      }`}
                    >
                      <MemberAvatar
                        name={m.name}
                        color={m.avatarColor}
                        size="xs"
                      />

                      {m.name.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm text-rose-700">{error}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                disabled={saving}
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingExpenseId
                    ? 'Update expense'
                    : 'Save expense'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}