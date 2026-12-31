import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, Search } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import PublicLayout from '../layouts/PublicLayout';
import DestinationCard from '../components/DestinationCard';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useTrips } from '../context/TripContext';
import { POPULAR_DESTINATIONS, TRAVEL_VIBES } from '../data/mockData';

export default function ExplorePage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { invitations } = useTrips();
  const [query, setQuery] = useState('');
  const [selectedVibe, setSelectedVibe] = useState('All');

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return POPULAR_DESTINATIONS.filter((destination) => {
      const searchableText = [
        destination.name,
        destination.country,
        destination.description,
        destination.vibe,
        ...(destination.highlights || []),
      ].join(' ').toLowerCase();
      const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery);
      const matchesVibe = selectedVibe === 'All' ||
        destination.vibe.toLowerCase().includes(selectedVibe.toLowerCase());

      return matchesQuery && matchesVibe;
    });
  }, [query, selectedVibe]);

  const isUnfiltered = !query.trim() && selectedVibe === 'All';
  const lead = isUnfiltered ? filtered[0] : null;
  const rest = lead ? filtered.slice(1) : filtered;

  const handleSelectDestination = (destination) => {
    navigate(`/trips/new?destination=${encodeURIComponent(`${destination.name}, ${destination.country}`)}`);
  };

  const Layout = isAuthenticated ? DashboardLayout : PublicLayout;
  const content = (
    <div>
      <PageHeader
        title="Explore India"
        description="Pick a place to start from. Dates, people and budget come next."
        actions={
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search places or things to do"
              aria-label="Search destinations"
              className="h-11 w-full border pl-10 pr-3 text-base sm:text-sm"
            />
          </div>
        }
      />

      <div className="flex flex-col gap-3 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by travel style">
          {['All', ...TRAVEL_VIBES].map((vibe) => (
            <button
              key={vibe}
              type="button"
              aria-pressed={selectedVibe === vibe}
              onClick={() => setSelectedVibe(vibe)}
              className={`tap min-h-10 shrink-0 rounded border px-3.5 text-sm font-medium ${
                selectedVibe === vibe
                  ? 'border-navy bg-navy text-white'
                  : 'border-slate-300 bg-white text-ink hover:border-navy'
              }`}
            >
              {vibe}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="tnum shrink-0 text-sm text-muted">
          {filtered.length} of {POPULAR_DESTINATIONS.length} places
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No places match"
          description="Try a different search or travel style."
          actionLabel="Clear search and filters"
          onAction={() => {
            setQuery('');
            setSelectedVibe('All');
          }}
        />
      ) : (
        <div key={selectedVibe} className="tab-enter">
          {lead && (
            <div className="mb-12 mt-2">
              <DestinationCard destination={lead} onSelect={handleSelectDestination} featured />
            </div>
          )}
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((destination) => (
              <DestinationCard
                key={destination.id}
                destination={destination}
                onSelect={handleSelectDestination}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Layout
      {...(isAuthenticated
        ? {
            invitationCount: invitations.length,
            onShowInvitations: () => navigate('/trips?tab=invitations'),
          }
        : {})}
    >
      {isAuthenticated ? content : <div className="frame py-10 sm:py-14">{content}</div>}
    </Layout>
  );
}
