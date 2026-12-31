import React, { useState } from 'react';
import { ThumbsUp, ThumbsDown, Plus, Trophy } from 'lucide-react';
import SectionHead from '../../components/SectionHead';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import SmartImage from '../../components/SmartImage';
import EmptyState from '../../components/EmptyState';
import { useTrips } from '../../context/TripContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';

export default function TripVotingTab({ trip, readOnly = false }) {
  const { voteOnPlace, addVotingPlace } = useTrips();
  const { showToast } = useToast();
  const isReadOnly = readOnly || trip.status === 'Completed';
  const [modalOpen, setModalOpen] = useState(false);
  const [sortByTop, setSortByTop] = useState(true);
  const [workingVoteId, setWorkingVoteId] = useState('');
  const [savingSuggestion, setSavingSuggestion] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'Food & Culture',
    description: '',
    estimatedCost: '3500',
  });
  const [error, setError] = useState('');

  const places = [...(trip.votingPlaces || [])];
  if (sortByTop) {
    places.sort((a, b) => b.likes - b.dislikes - (a.likes - a.dislikes));
  }

  const topWinner = places[0];

  const handleSuggest = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.description.trim()) {
      setError('Please enter both a place name and short description.');
      return;
    }
    if (!Number.isSafeInteger(Number(form.estimatedCost)) || Number(form.estimatedCost) < 0) {
      setError('Enter an estimated cost as a whole-rupee amount.');
      return;
    }
    setSavingSuggestion(true);
    try {
      await addVotingPlace(trip.id, form);
      showToast(`Added "${form.name.trim()}" to group voting!`);
      setForm({ name: '', category: 'Food & Culture', description: '', estimatedCost: '3500' });
      setError('');
      setModalOpen(false);
    } catch (suggestError) {
      setError(suggestError.message || 'Unable to add this suggestion.');
    } finally {
      setSavingSuggestion(false);
    }
  };

  const handleVote = async (place, vote) => {
    setWorkingVoteId(place.id);
    try {
      await voteOnPlace(trip.id, place.id, vote);
    } catch (voteError) {
      showToast(voteError.message || 'Unable to save your vote.', 'error');
    } finally {
      setWorkingVoteId('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <SectionHead title="Places to vote on" description="Everyone gets one vote on each place. The favourites shape the final plan.">
          <button
            type="button"
            onClick={() => setSortByTop((prev) => !prev)}
            className={`rounded border px-3.5 py-2 text-xs font-semibold transition-colors ${
              sortByTop
                ? 'border-action/30 bg-action/10 text-action'
                : 'border-line bg-white text-slate-600'
            }`}
          >
            {sortByTop ? 'Sorted by votes' : 'Sort by votes'}
          </button>
          {!isReadOnly && (
            <Button
              size="sm"
              iconLeft={<Plus className="h-4 w-4" />}
              onClick={() => setModalOpen(true)}
            >
              Suggest a place
            </Button>
          )}
      </SectionHead>

      {/* Leading Pick Banner */}
      {topWinner && topWinner.likes > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-pale px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-navy">
              <Trophy className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm text-navy">
                Leading so far
              </p>
              <p className="text-lg font-bold tracking-[-0.02em] text-ink">
                {topWinner.name}, {topWinner.likes} yes and {topWinner.dislikes} pass
              </p>
            </div>
          </div>
          <span className="rounded bg-white px-3 py-1 text-xs font-semibold text-action">
            About {formatCurrency(topWinner.estimatedCost)} each
          </span>
        </div>
      )}

      {places.length === 0 ? (
        <EmptyState
          icon={ThumbsUp}
          title="No places suggested yet"
          description={isReadOnly ? 'No voting suggestions were recorded for this completed trip.' : 'Suggest restaurants, landmarks, or day tours for your friends to vote on.'}
          actionLabel={isReadOnly ? undefined : 'Suggest first place'}
          onAction={isReadOnly ? undefined : () => setModalOpen(true)}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {places.map((place) => {
            const totalVotes = place.likes + place.dislikes;
            const approvalPct = totalVotes > 0 ? Math.round((place.likes / totalVotes) * 100) : 0;

            return (
              <div
                key={place.id}
                className="lift flex flex-col overflow-hidden rounded-3xl bg-white shadow-card"
              >
                <div className="relative h-64 overflow-hidden">
                  <SmartImage
                    src={place.image}
                    alt={place.name}
                    fallbackLabel={place.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,33,56,0.1)_30%,rgba(15,33,56,0.85))]" />
                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
                    <span className="rounded bg-white px-3 py-1 text-xs font-semibold text-action">
                      {place.category}
                    </span>
                    <span className="rounded bg-white px-3 py-1 text-xs font-semibold text-ink">
                      {formatCurrency(place.estimatedCost)} each
                    </span>
                  </div>
                  <h4 className="absolute inset-x-5 bottom-4 text-[1.75rem] font-bold leading-[1.05] tracking-[-0.03em] text-white">
                    {place.name}
                  </h4>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <p className="text-sm leading-relaxed text-slate-600">{place.description}</p>

                  {/* Results Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-ink">
                        {approvalPct}% say yes
                      </span>
                      <span className="text-muted">{totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-line">
                      <div
                        className="h-full rounded-full bg-action transition-[width] duration-300"
                        style={{ width: `${approvalPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Like / Dislike Buttons */}
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
                    <button
                      type="button"
                      disabled={isReadOnly || workingVoteId === place.id}
                      onClick={() => handleVote(place, 'like')}
                      className={`inline-flex items-center justify-center gap-2 tap rounded border py-3 text-base font-semibold disabled:opacity-60 disabled:cursor-not-allowed ${
                        place.userVote === 'like'
                          ? 'border-action bg-action text-white'
                          : 'border-line bg-paper text-ink hover:border-action/50 hover:text-action'
                      }`}
                    >
                      <ThumbsUp className="h-4 w-4" />
                      <span>Yes ({place.likes})</span>
                    </button>
                    <button
                      type="button"
                      disabled={isReadOnly || workingVoteId === place.id}
                      onClick={() => handleVote(place, 'dislike')}
                      className={`inline-flex items-center justify-center gap-2 tap rounded border py-3 text-base font-semibold disabled:opacity-60 disabled:cursor-not-allowed ${
                        place.userVote === 'dislike'
                          ? 'border-rose-500 bg-rose-500 text-white'
                          : 'border-line bg-paper text-slate-600 hover:border-rose-300 hover:text-rose-600'
                      }`}
                    >
                      <ThumbsDown className="h-4 w-4" />
                      <span>Pass ({place.dislikes})</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Suggest Place Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Suggest a place to vote on"
        subtitle="Your friends can upvote or pass on this recommendation"
      >
        <form onSubmit={handleSuggest} className="space-y-4">
          <div>
            <label className="field-label">Place name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                setError('');
              }}
              placeholder="e.g., Sunset Cliffside Rooftop Bar"
              className="field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="field"
              >
                <option value="Food & Culture">Food &amp; Culture</option>
                <option value="Nature & Views">Nature &amp; Views</option>
                <option value="Adventure">Adventure</option>
                <option value="Art & Nightlife">Art &amp; Nightlife</option>
                <option value="Wellness & Spa">Wellness &amp; Spa</option>
              </select>
            </div>
            <div>
              <label className="field-label">
                Estimated cost (₹)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.estimatedCost}
                onChange={(e) => setForm({ ...form, estimatedCost: e.target.value })}
                className="field"
              />
            </div>
          </div>

          <div>
            <label className="field-label">
              Short description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => {
                setForm({ ...form, description: e.target.value });
                setError('');
              }}
              placeholder="Why should the group check this out?"
              className="field"
            />
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingSuggestion}>{savingSuggestion ? 'Saving...' : 'Add suggestion'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
