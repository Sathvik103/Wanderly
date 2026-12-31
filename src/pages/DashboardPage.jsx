import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import TripCard from '../components/TripCard';
import ActivityCard from '../components/ActivityCard';
import BudgetCard from '../components/BudgetCard';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import SmartImage from '../components/SmartImage';
import Tabs from '../components/Tabs';
import NextTripBanner from '../features/trips/NextTripBanner';
import DuplicateTripModal from '../features/trips/DuplicateTripModal';
import { useTrips } from '../context/TripContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateRange } from '../utils/formatters';
import { getGroupPreferences } from '../utils/preferences';

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Starts in 20 days", counted in whole local days. */
function describeStart(trip) {
  const [year, month, day] = String(trip.startDate || '').slice(0, 10).split('-').map(Number);
  if (!year) return 'Your next trip';
  const now = new Date();
  const days = Math.round(
    (new Date(year, month - 1, day) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / DAY_MS
  );
  if (days > 1) return `Starts in ${days} days`;
  if (days === 1) return 'Starts tomorrow';
  if (days === 0) return 'Starts today';
  return 'Under way';
}

export default function DashboardPage({ tripsOnly = false }) {
  const location = useLocation();
  const requestedTripTab = new URLSearchParams(location.search).get('tab');
  const {
    trips,
    tripsLoading,
    tripsError,
    invitations,
    invitationsLoading,
    invitationsError,
    refreshInvitations,
    activities,
    acceptInvitation,
    declineInvitation,
    duplicateTrip,
  } = useTrips();

  const { showToast } = useToast();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTripTab, setActiveTripTab] = useState(() =>
    ['active', 'invitations', 'previous'].includes(requestedTripTab) ? requestedTripTab : 'active'
  );
  const [workingInviteId, setWorkingInviteId] = useState('');
  const [duplicateTarget, setDuplicateTarget] = useState(null);

  const handleDuplicateConfirm = async (payload) => {
    if (!duplicateTarget) return;

    const newTrip = await duplicateTrip(duplicateTarget.id, payload);

    setDuplicateTarget(null);
    showToast(`Draft created: ${newTrip.name}`);
    navigate(`/trips/new?draft=${newTrip.id}`);
  };

  useEffect(() => {
    refreshInvitations();
  }, [refreshInvitations]);

  useEffect(() => {
    setActiveTripTab(
      ['active', 'invitations', 'previous'].includes(requestedTripTab) ? requestedTripTab : 'active'
    );
  }, [requestedTripTab]);

  const filteredTrips = useMemo(() => {
    if (!searchQuery.trim()) return trips;

    const q = searchQuery.toLowerCase();

    return trips.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        t.members?.some(
          (member) =>
            member.preferencesSubmitted &&
            member.vibe?.toLowerCase().includes(q)
        )
    );
  }, [trips, searchQuery]);

  const upcomingTrips = useMemo(
    () => filteredTrips.filter((t) => t.status !== 'Completed'),
    [filteredTrips]
  );

  const previousTrips = useMemo(
    () => filteredTrips.filter((t) => t.status === 'Completed'),
    [filteredTrips]
  );

  // The nearest trip that has not finished, whatever is typed in the search field.
  const nextTrip = useMemo(() => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return trips
      .filter((trip) => !['Completed', 'Draft'].includes(trip.status) && String(trip.endDate || '').slice(0, 10) >= today)
      .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))[0] || null;
  }, [trips]);

  const totalPlannedBudget = useMemo(
    () =>
      upcomingTrips.reduce(
        (sum, trip) =>
          sum + getGroupPreferences(trip).totalGroupBudget,
        0
      ),
    [upcomingTrips]
  );

  const handleAcceptInvite = async (invite) => {
    setWorkingInviteId(invite.id);

    try {
      const result = await acceptInvitation(invite.id);

      showToast(
        result.alreadyAccepted
          ? `You are already in ${invite.tripName}`
          : `You joined ${invite.tripName}`
      );

      if (result?.tripId) {
        navigate(
          result.preferencesSubmitted
            ? `/trips/${result.tripId}`
            : `/trips/${result.tripId}/preferences`
        );
      }
    } catch (error) {
      showToast(
        error.message || 'Unable to accept invitation.',
        'error'
      );
    } finally {
      setWorkingInviteId('');
    }
  };

  const handleDeclineInvite = async (invite) => {
    setWorkingInviteId(invite.id);

    try {
      await declineInvitation(invite.id);

      showToast(
        `Declined invitation to ${invite.tripName}`,
        'info'
      );
    } catch (error) {
      showToast(
        error.message || 'Unable to decline invitation.',
        'error'
      );
    } finally {
      setWorkingInviteId('');
    }
  };

  const handleShowInvitations = () => {
    setActiveTripTab('invitations');
    document.getElementById('trips')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const invitationsSection = (
    <section aria-label="Trip invitations">
      {invitationsError && (
        <p role="alert" className="mb-4 rounded border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {invitationsError}
        </p>
      )}

      {invitationsLoading && invitations.length === 0 ? (
        <div role="status" className="py-8">
          <p className="mb-3 text-sm text-muted">Checking for invitations</p>
          <div className="line-loader" />
        </div>
      ) : invitations.length === 0 ? (
        <p className="border-b border-line py-8 text-base text-muted">
          No invitations waiting. When a friend adds you to a trip, it shows up here.
        </p>
      ) : (
        <ul className="divide-y divide-line border-b border-line">
          {invitations.map((invite) => {
            const isWorking = workingInviteId === invite.id;

            return (
              <li key={invite.id} className="flex flex-col gap-5 py-6 sm:flex-row sm:items-center">
                <SmartImage
                  src={invite.coverImage}
                  alt=""
                  className="aspect-[16/9] w-full shrink-0 rounded-xl object-cover sm:aspect-[4/3] sm:w-40"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-xl font-bold leading-tight text-ink [overflow-wrap:anywhere]">{invite.tripName}</h3>
                  <p className="mt-1.5 text-sm text-ink">
                    {invite.destination}, {formatDateRange(invite.startDate, invite.endDate)}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Invited by {invite.invitedBy}. {invite.membersCount} travelling so far. You add your preferences after joining.
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button variant="outline" disabled={isWorking} onClick={() => handleDeclineInvite(invite)}>
                    Decline
                  </Button>
                  <Button disabled={isWorking} onClick={() => handleAcceptInvite(invite)}>
                    {isWorking ? 'Joining' : 'Accept'}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  const tripTabs = [
    { id: 'active', label: 'Active and upcoming', count: upcomingTrips.length },
    { id: 'invitations', label: 'Invitations', count: invitations.length },
    { id: 'previous', label: 'Previous', count: previousTrips.length },
  ];

  const searchField = (
    <div className="relative w-full sm:w-64">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search trips"
        aria-label="Search trips"
        className="h-11 w-full border pl-10 pr-3 text-base sm:text-sm"
      />
    </div>
  );

  const createButton = (
    <Button to="/trips/new" iconLeft={<Plus className="h-4 w-4" />}>
      Create trip
    </Button>
  );

  return (
    <DashboardLayout invitationCount={invitations.length} onShowInvitations={handleShowInvitations}>
      {tripsOnly ? (
        <PageHeader
          title="Your trips"
          actions={
            <>
              {searchField}
              {createButton}
            </>
          }
        />
      ) : (
        <>
          <NextTripBanner trip={nextTrip} startsIn={nextTrip ? describeStart(nextTrip) : ''} />

          <section aria-label="Summary" className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
            <BudgetCard label="Active and upcoming" value={upcomingTrips.length} />
            <BudgetCard label="Invitations waiting" value={invitations.length} />
            <BudgetCard label="Group budgets combined" value={formatCurrency(totalPlannedBudget)} />
            <BudgetCard label="Trips completed" value={previousTrips.length} />
          </section>
        </>
      )}

      <div className={`grid gap-x-10 gap-y-12 ${tripsOnly ? 'mt-3' : 'mt-14 xl:grid-cols-[minmax(0,1fr)_320px]'}`}>
        <section id="trips" className="min-w-0 scroll-mt-24">
          {!tripsOnly && (
            <div className="mb-2 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-[1.75rem] font-bold leading-tight tracking-[-0.03em] text-ink">Your trips</h2>
              {searchField}
            </div>
          )}

          <Tabs label="Trips" tabs={tripTabs} value={activeTripTab} onChange={setActiveTripTab} />

          <div key={activeTripTab} className="tab-enter pt-6">
            {tripsError && activeTripTab === 'active' && (
              <p role="alert" className="mb-5 rounded border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {tripsError}
              </p>
            )}

            {activeTripTab === 'active' && (
              tripsLoading && trips.length === 0 ? (
                <div role="status" className="py-10">
                  <p className="mb-3 text-sm text-muted">Loading your trips</p>
                  <div className="line-loader" />
                </div>
              ) : upcomingTrips.length === 0 ? (
                <EmptyState
                  title={searchQuery.trim() ? 'No trips match that search' : 'No upcoming trips'}
                  description={
                    searchQuery.trim()
                      ? 'Try a trip name, a place, or a travel style.'
                      : 'Create a trip to invite friends, agree on a budget and build the plan.'
                  }
                  actionLabel={searchQuery.trim() ? 'Clear search' : 'Create trip'}
                  onAction={() => (searchQuery.trim() ? setSearchQuery('') : navigate('/trips/new'))}
                />
              ) : (
                <div className={`grid gap-6 md:grid-cols-2 ${tripsOnly ? 'lg:grid-cols-3' : ''}`}>
                  {upcomingTrips.map((trip) => (
                    <TripCard key={trip.id} trip={trip} />
                  ))}
                </div>
              )
            )}

            {activeTripTab === 'invitations' && invitationsSection}

            {activeTripTab === 'previous' && (
              previousTrips.length === 0 ? (
                <p className="border-b border-line py-8 text-base text-muted">
                  Trips move here once they are marked completed.
                </p>
              ) : (
                <div className={`grid gap-6 md:grid-cols-2 ${tripsOnly ? 'lg:grid-cols-3' : ''}`}>
                  {previousTrips.map((trip) => (
                    <TripCard key={trip.id} trip={trip} onDuplicate={(selected) => setDuplicateTarget(selected)} />
                  ))}
                </div>
              )
            )}
          </div>
        </section>

        {!tripsOnly && (
          <aside className="min-w-0">
            <h2 className="pb-3 text-xl font-bold text-ink">Recent activity</h2>
            {activities.length === 0 ? (
              <p className="py-5 text-sm leading-relaxed text-muted">
                Votes, expenses and new members will be listed here.
              </p>
            ) : (
              <div className="panel divide-y divide-line px-5">
                {activities.slice(0, 6).map((activity) => (
                  <ActivityCard key={activity.id} activity={activity} />
                ))}
              </div>
            )}
          </aside>
        )}
      </div>

      <DuplicateTripModal
        isOpen={Boolean(duplicateTarget)}
        onClose={() => setDuplicateTarget(null)}
        trip={duplicateTarget}
        onConfirm={handleDuplicateConfirm}
      />
    </DashboardLayout>
  );
}
