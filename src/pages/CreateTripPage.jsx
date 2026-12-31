import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Plus, X, Check, ArrowLeft, ArrowRight, RotateCw } from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import Button from '../components/Button';
import Stamps from '../features/create-trip/Stamps';
import TripSentence from '../features/create-trip/TripSentence';
import { labelOf } from '../features/create-trip/scenes';
import Trail from '../features/create-trip/Trail';
import Postcard, { PostcardFront } from '../features/create-trip/Postcard';
import '../features/create-trip/create-trip.css';
import BudgetSelector, { MAX_BUDGET } from '../components/BudgetSelector';
import { TRAVEL_INTERESTS, TRAVEL_VIBES } from '../data/mockData';
import { useTrips } from '../context/TripContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDateRange, getUtcTodayIsoDate } from '../utils/formatters';
import { isValidGmailAddress, normalizeEmail } from '../utils/validators';
import { useAuth } from '../context/AuthContext';
import { tripService } from '../services/tripService';

function addDaysToIsoDate(date, days) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** The rules for the first step, one message per field. */
function basicsErrors(form, todayIso) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Please enter a trip name.';
  if (!form.destination.trim()) errors.destination = 'Please choose or type a destination.';
  if (!(form.startingLocation || '').trim()) errors.startingLocation = 'Please enter your starting location.';
  if (!form.startDate || !form.endDate) errors.startDate = 'Please select both starting and ending dates.';
  else if (form.startDate < todayIso) errors.startDate = 'Starting date cannot be in the past. Choose today or a future date.';
  else if (form.endDate < form.startDate) errors.endDate = 'Ending date cannot be earlier than starting date.';
  if (Number(form.memberCount) < 1) errors.memberCount = 'Number of members must be at least 1.';
  return errors;
}
const FIELD_IDS = {
  name: 'trip-name',
  memberCount: 'trip-members',
  startingLocation: 'trip-from',
  destination: 'trip-to',
  startDate: 'trip-start',
  endDate: 'trip-end',
};

/** Names suggested from the destination follow it; a name the user typed is never touched. */
const suggestedNames = (destination) => ['Crew Trip', 'Group Escape'].map((ending) => `${destination.split(',')[0]} ${ending}`);

export default function CreateTripPage() {
  const [searchParams] = useSearchParams();
  const initialDest = searchParams.get('destination') || '';
  const draftParamId = searchParams.get('draft') || '';
  const navigate = useNavigate();
  const { createTrip } = useTrips();
  const { showToast } = useToast();
  const { user } = useAuth();
  const draftStorageKey = `wanderly_trip_draft_${user?.id || 'guest'}`;
  const [savedDraft] = useState(() => {
    if (draftParamId) return null;
    try {
      const raw = user?.id ? sessionStorage.getItem(draftStorageKey) : null;
      const saved = raw ? JSON.parse(raw) : null;
      return saved?.draftTripId && saved?.formData ? saved : null;
    } catch {
      return null;
    }
  });
  const [initialDraftId] = useState(draftParamId || savedDraft?.draftTripId || '');

  const [step, setStep] = useState(draftParamId ? 1 : (savedDraft?.step || 1));
  const [emailInput, setEmailInput] = useState('');
  const [stepError, setStepError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [previewDestination, setPreviewDestination] = useState('');
  const stampFrom = useRef(null);
  const headingRef = useRef(null);
  const shownStep = useRef(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generationStatus, setGenerationStatus] = useState('');
  const [budgetRecommendation, setBudgetRecommendation] = useState(null);
  const [hasGenerationFailed, setHasGenerationFailed] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [draftTripId, setDraftTripId] = useState(draftParamId || savedDraft?.draftTripId || '');
  const [invitationStatuses, setInvitationStatuses] = useState([]);
  const submissionLockRef = useRef(false);
  const submissionIdRef = useRef(0);
  const generationControllerRef = useRef(null);
  const todayIso = getUtcTodayIsoDate();

  // The landing page's planning bar hands over dates and group size in the URL.
  const isoParam = (key) => (/^\d{4}-\d{2}-\d{2}$/.test(searchParams.get(key) || '') ? searchParams.get(key) : '');
  const initialStart = isoParam('start') >= todayIso ? isoParam('start') : todayIso;
  const initialEnd = isoParam('end') >= initialStart ? isoParam('end') : addDaysToIsoDate(initialStart, 5);
  const travellersParam = Number(searchParams.get('travellers'));
  const initialTravellers = Number.isInteger(travellersParam) && travellersParam >= 1 && travellersParam <= 30
    ? travellersParam
    : 4;

  const defaultFormData = {
    name: initialDest ? `${initialDest.split(',')[0]} Group Escape` : '',
    destination: initialDest,
    startingLocation: '',
    startDate: initialStart,
    endDate: initialEnd,
    memberCount: initialTravellers,
    invitedEmails: [],
    budgetPerPerson: 8000,
    vibe: 'Food and Culture',
    interests: ['Street Food', 'Photography', 'Local Markets'],
  };
  const [formData, setFormData] = useState(savedDraft?.formData || defaultFormData);

  useEffect(() => () => generationControllerRef.current?.abort(), []);

  useEffect(() => {
    if (!initialDraftId) return undefined;
    let cancelled = false;
    tripService.getTripById(initialDraftId)
      .then((trip) => {
        if (cancelled) return;
        if (trip.status !== 'Draft' || ['pending', 'running', 'failed'].includes(trip.generation?.status)) {
          sessionStorage.removeItem(draftStorageKey);
          showToast('Your trip was already submitted. Opening it now.');
          navigate(`/trips/${trip.id}`, { replace: true });
          return;
        }
        const invitations = trip.invitations || [];
        setInvitationStatuses(invitations);
        setFormData((previous) => ({
          ...previous,
          name: trip.name,
          destination: trip.destination,
          startingLocation: trip.startingLocation || '',
          startDate: trip.startDate,
          endDate: trip.endDate,
          memberCount: trip.expectedMembers,
          invitedEmails: invitations.map((invitation) => invitation.email),
          budgetPerPerson: trip.budgetPerPerson || previous.budgetPerPerson,
          vibe: trip.vibe || previous.vibe,
          interests: Array.isArray(trip.interests) && trip.interests.length > 0
            ? trip.interests
            : previous.interests,
        }));
        setStep((previous) => (draftParamId ? 1 : Math.max(2, previous)));
      })
      .catch(() => {
        if (cancelled) return;
        sessionStorage.removeItem(draftStorageKey);
        setDraftTripId('');
        setInvitationStatuses([]);
        setFormData(defaultFormData);
        setStep(1);
        setStepError('Your saved trip draft expired or is no longer available. Start again.');
      });
    return () => { cancelled = true; };
  }, [initialDraftId]);

  useEffect(() => {
    if (!user?.id) return;
    try {
      if (!draftTripId) {
        sessionStorage.removeItem(draftStorageKey);
        return;
      }
      sessionStorage.setItem(draftStorageKey, JSON.stringify({ draftTripId, formData, step }));
    } catch {
      // Draft persistence is a convenience; the database remains authoritative.
    }
  }, [draftStorageKey, draftTripId, formData, step, user?.id]);

  const selectedVibes = Array.isArray(formData.vibe)
    ? formData.vibe
    : String(formData.vibe || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

  const toggleVibe = (vibe) => {
    setFormData((prev) => {
      const current = Array.isArray(prev.vibe)
        ? prev.vibe
        : String(prev.vibe || '')
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean);
      const exists = current.includes(vibe);
      const next = exists ? current.filter((item) => item !== vibe) : [...current, vibe];
      return { ...prev, vibe: next.join(', ') };
    });
  };

  const validateCurrentStep = () => {
    if (step === 1) {
      const errors = basicsErrors(formData, todayIso);
      setFieldErrors(errors);
      const first = Object.keys(FIELD_IDS).find((field) => errors[field]);
      if (first) {
        document.getElementById(FIELD_IDS[first])?.focus();
        return false;
      }
    }
    if (step === 3) {
      const budget = Number(formData.budgetPerPerson);
      if (!Number.isSafeInteger(budget) || budget <= 0 || budget > MAX_BUDGET) {
        setStepError('Enter a whole-rupee budget from ₹1 to ₹10,00,000.');
        return false;
      }
      if (!selectedVibes.length) {
        setStepError('Select at least one preferred travel vibe.');
        return false;
      }
      if (!formData.interests.length) {
        setStepError('Select at least one travel interest.');
        return false;
      }
    }
    setStepError('');
    return true;
  };

  const updateBasics = (changes) => {
    setFormData((previous) => ({ ...previous, ...changes }));
    setFieldErrors((previous) => {
      const next = { ...previous };
      Object.keys(changes).forEach((field) => delete next[field]);
      return next;
    });
    setStepError('');
  };

  const pickPlace = (place, source) => {
    stampFrom.current = source.getBoundingClientRect();
    setPreviewDestination('');
    updateBasics({
      destination: labelOf(place),
      name: !formData.name || suggestedNames(formData.destination).includes(formData.name)
        ? `${place.name} Crew Trip`
        : formData.name,
    });
    setFieldErrors(({ name, ...rest }) => rest);
  };

  // Each new camp starts at the top of the page, with the climb in view.
  useEffect(() => {
    if (shownStep.current !== null && shownStep.current !== step) {
      window.scrollTo({ top: 0 });
      headingRef.current?.focus({ preventScroll: true });
    }
    shownStep.current = step;
  }, [step]);

  const updateInvitationStatuses = (items) => {
    setInvitationStatuses(items || []);
  };

  const ensureDraftTrip = async (draftFormData = formData) => {
    if (!draftTripId) {
      const draft = await tripService.createTripDraft(draftFormData);
      setDraftTripId(draft.id);
      return draft.id;
    }
    const updated = await tripService.updateTripDraft(draftTripId, draftFormData);
    updateInvitationStatuses(updated.invitations);
    return draftTripId;
  };

  const handleNext = async () => {
    if (!validateCurrentStep()) return;
    setStepError('');
    if ((step === 1 && draftTripId) || step === 3) {
      setIsSubmitting(true);
      try {
        await ensureDraftTrip();
      } catch (error) {
        setStepError(error.message || 'Unable to save trip details. Please try again.');
        setIsSubmitting(false);
        return;
      }
      setIsSubmitting(false);
    }
    setStep((prev) => Math.min(4, prev + 1));
  };

  const handleBack = () => {
    if (step === 4 && submissionLockRef.current) {
      submissionIdRef.current += 1;
      submissionLockRef.current = false;
      generationControllerRef.current?.abort();
      generationControllerRef.current = null;
      setIsSubmitting(false);
      setGenerationStatus('');
    }
    setStepError('');
    setBudgetRecommendation(null);
    setHasGenerationFailed(false);
    setStep((prev) => Math.max(1, prev - 1));
  };

  /** From the review back to the part that needs changing. */
  const goToStep = (target) => {
    if (isSubmitting || submissionLockRef.current) return;
    setStepError('');
    setBudgetRecommendation(null);
    setStep(target);
  };

  const handleAddEmail = async () => {
    if (isInviting) return;
    const trimmed = normalizeEmail(emailInput);
    if (!trimmed) {
      setStepError('Enter your friend’s Gmail address.');
      return;
    }
    if (!isValidGmailAddress(trimmed)) {
      setStepError('Enter a valid Gmail address ending in @gmail.com.');
      return;
    }
    if (trimmed === normalizeEmail(user?.email)) {
      setStepError('You cannot invite your own email address.');
      return;
    }
    if (formData.invitedEmails.includes(trimmed)) {
      setStepError('That friend has already been added.');
      return;
    }
    setIsInviting(true);
    setStepError('');
    try {
      const activeDraftId = await ensureDraftTrip();
      const invitation = await tripService.inviteMemberToTrip(activeDraftId, trimmed);
      setFormData((prev) => ({
        ...prev,
        invitedEmails: [...prev.invitedEmails, trimmed],
      }));
      setInvitationStatuses((prev) => [
        ...prev.filter((item) => item.email !== trimmed),
        invitation,
      ]);
      setEmailInput('');
      if (invitation.deliveryStatus === 'failed') {
        setStepError(`The invitation to ${trimmed} was saved, but the email could not be delivered. Use Retry to send it again.`);
      }
    } catch (error) {
      setStepError(error.message || 'Unable to send this invitation. Please try again.');
    } finally {
      setIsInviting(false);
    }
  };

  const handleRemoveEmail = async (email) => {
    const invitation = invitationStatuses.find((item) => item.email === email);
    if (invitation?.status === 'Accepted') {
      setStepError('This friend has already accepted and cannot be removed from the invitation list.');
      return;
    }
    if (draftTripId && invitation) {
      try {
        await tripService.removeTripInvitation(draftTripId, invitation.id);
      } catch (error) {
        setStepError(error.message || 'Unable to remove this pending invitation.');
        return;
      }
    }
    setFormData((prev) => ({
      ...prev,
      invitedEmails: prev.invitedEmails.filter((item) => item !== email),
    }));
    setInvitationStatuses((prev) => prev.filter((item) => item.email !== email));
    setStepError('');
  };

  const handleResendInvitation = async (invitation) => {
    if (!draftTripId || isInviting) return;
    setIsInviting(true);
    setStepError('');
    try {
      const updated = await tripService.resendTripInvitation(draftTripId, invitation.id);
      setInvitationStatuses((prev) => prev.map((item) => item.id === updated.id ? updated : item));
      if (updated.deliveryStatus === 'failed') {
        setStepError(`The email to ${invitation.email} still could not be delivered.`);
      }
    } catch (error) {
      setStepError(error.message || 'Unable to resend this invitation.');
    } finally {
      setIsInviting(false);
    }
  };

  const toggleInterest = (interest) => {
    setFormData((prev) => {
      const exists = prev.interests.includes(interest);
      return {
        ...prev,
        interests: exists
          ? prev.interests.filter((i) => i !== interest)
          : [...prev.interests, interest],
      };
    });
  };

  const handleCreateTrip = async (tripFormData = formData) => {
    if (submissionLockRef.current) return;
    submissionLockRef.current = true;
    const requestId = ++submissionIdRef.current;
    const controller = new AbortController();
    generationControllerRef.current = controller;
    setStepError('');
    setBudgetRecommendation(null);
    setHasGenerationFailed(false);
    setGenerationStatus('Saving your trip. Your itinerary is generated in the background, so you can safely leave or refresh this page.');
    setIsSubmitting(true);
    try {
      const activeDraftId = draftTripId || await ensureDraftTrip(tripFormData);
      if (requestId !== submissionIdRef.current || controller.signal.aborted) return;
      const created = await createTrip(
        { ...tripFormData, draftId: activeDraftId },
        { signal: controller.signal }
      );
      if (requestId !== submissionIdRef.current || controller.signal.aborted) return;
      sessionStorage.removeItem(draftStorageKey);
      showToast(
        created.generation && ['pending', 'running'].includes(created.generation.status)
          ? `"${created.name}" saved! Your itinerary is being generated.`
          : `"${created.name}" created and saved!`
      );
      if (created.invitationWarnings?.length) {
        showToast(created.invitationWarnings[0], 'error');
      }
      navigate(`/trips/${created.id}`);
    } catch (error) {
      if (controller.signal.aborted || requestId !== submissionIdRef.current) return;
      if (error.budgetRecommendation) setBudgetRecommendation(error.budgetRecommendation);
      setHasGenerationFailed(true);
      setStepError(error.message || 'Unable to create the trip. Please retry.');
    } finally {
      if (requestId === submissionIdRef.current) {
        submissionLockRef.current = false;
        generationControllerRef.current = null;
        setIsSubmitting(false);
        setGenerationStatus('');
      }
    }
  };

  const handleCancel = async () => {
    if (isSubmitting) return;
    if (draftTripId) {
      setIsSubmitting(true);
      try {
        await tripService.deleteTripDraft(draftTripId);
        sessionStorage.removeItem(draftStorageKey);
      } catch (error) {
        setStepError(error.message || 'Unable to cancel this trip draft.');
        setIsSubmitting(false);
        return;
      }
      setIsSubmitting(false);
    }
    navigate('/dashboard');
  };

  return (
    <AppLayout>
      <div className="ct-page">
      <div aria-hidden="true" className="ct-paper" />
      <h1 className="ct-display relative z-[1] mb-5 text-[clamp(2.5rem,6vw,5rem)] leading-none text-ink">Create a trip</h1>
      {step < 4 && <div className="ct-strip mb-5 lg:hidden"><PostcardFront form={formData} preview={previewDestination} compact /></div>}
      <Trail step={step} />
      {step === 4 && <div className="mx-auto mb-10 max-w-md lg:hidden"><Postcard form={formData} finished onInvite={() => goToStep(2)} /></div>}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
        <aside className="hidden lg:sticky lg:z-[1] lg:top-24 lg:order-last lg:block lg:col-span-5 xl:col-span-4 xl:col-start-9">
          <Postcard form={formData} preview={previewDestination} stampFrom={stampFrom} finished={step === 4} onInvite={() => goToStep(2)} />
        </aside>
        <div className="min-w-0 space-y-6 lg:col-span-7 xl:col-span-8">
        {/* Wizard Card */}
        <div>
          {/* Basic details */}
          {step === 1 && (
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="sr-only">Basics</h2>
              <TripSentence
                form={formData}
                errors={fieldErrors}
                today={todayIso}
                onChange={updateBasics}
                onSubmit={handleNext}
              />
              <h3 id="stamps-title" className="mb-3 mt-10 text-base font-semibold text-ink">Or choose a stamp</h3>
              <div role="group" aria-labelledby="stamps-title">
                <Stamps destination={formData.destination} onPreview={setPreviewDestination} onPick={pickPlace} />
              </div>
            </div>
          )}

          {/* Invite friends */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 ref={headingRef} tabIndex={-1} className="ct-display text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.05] text-ink outline-none">
                  Who’s coming along?
                </h2>
                <p className="mt-3 max-w-[60ch] text-base text-muted">
                  Add friends with Gmail addresses and send invitations now. The trip workspace is
                  finalized when you complete the four steps.
                </p>
                {user?.isEmailVerified === false && (
                  <p className="mt-2 rounded border border-amber-200 bg-amber-50 px-3.5 py-2 text-sm text-amber-900">
                    Please verify your email in{' '}
                    <Link to="/settings" className="font-bold underline underline-offset-2">
                      Account settings
                    </Link>{' '}
                    before sending invitations, or choose Continue to go on as a solo organizer.
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      setStepError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddEmail();
                      }
                    }}
                    aria-label="Friend’s Gmail address"
                    placeholder="friend@gmail.com"
                    className="field pl-10 pr-4 bg-white"
                  />
                </div>
                <Button
                  type="button"
                  onClick={handleAddEmail}
                  disabled={isInviting}
                  iconLeft={<Plus className="h-4 w-4" />}
                >
                  {isInviting ? 'Sending...' : 'Add friend'}
                </Button>
              </div>

              <div className="pt-3">
                <p className="text-base font-semibold text-ink">
                  Invited members ({formData.invitedEmails.length})
                </p>
                {formData.invitedEmails.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">
                    No friends added yet. Enter a Gmail address above or skip to continue as solo organizer.
                  </p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {formData.invitedEmails.map((email) => {
                      const invitation = invitationStatuses.find((item) => item.email === email);
                      const accepted = invitation?.status === 'Accepted';
                      const needsResend = invitation?.status === 'Pending' &&
                        (invitation.deliveryStatus === 'failed' || new Date(invitation.expiresAt) <= new Date());
                      return (
                        <span
                          key={email}
                          className="inline-flex items-center gap-2 rounded border border-action/25 bg-white px-3.5 py-1.5 text-base font-semibold text-ink"
                        >
                          <span>{email}</span>
                          <span className={`rounded px-2 py-0.5 text-sm font-bold ${accepted ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                            {invitation?.status || 'Pending'}
                          </span>
                          {invitation?.deliveryStatus === 'failed' && (
                            <span className="text-sm font-medium text-rose-600">Email failed</span>
                          )}
                          {needsResend && (
                            <button
                              type="button"
                              disabled={isInviting}
                              onClick={() => handleResendInvitation(invitation)}
                              className="inline-flex items-center gap-1 rounded bg-action/10 px-2 py-1 text-sm font-bold text-action disabled:opacity-50"
                              aria-label={`Resend invitation to ${email}`}
                            >
                              <RotateCw className="h-3 w-3" /> Retry
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveEmail(email)}
                            disabled={accepted || isInviting}
                            className="rounded p-0.5 text-muted hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label={`Remove ${email}`}
                            title={accepted ? 'Invitation already accepted' : 'Remove pending invitation'}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Preferences */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 ref={headingRef} tabIndex={-1} className="ct-display text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.05] text-ink outline-none">
                  How do you like to travel?
                </h2>
                <p className="mt-3 max-w-[60ch] text-base text-muted">
                  Tell us how you like to travel. Your preferences will help Wanderly build a trip that works for everyone. These are your individual preferences, not a shared group budget.
                </p>
              </div>

              <BudgetSelector
                id="creator-budget"
                value={formData.budgetPerPerson}
                onChange={(budgetPerPerson) => setFormData((previous) => ({ ...previous, budgetPerPerson }))}
              />

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="block text-base font-semibold text-ink">
                    Preferred travel vibe
                  </p>
                  <span className="text-sm text-muted">Select one or more</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {TRAVEL_VIBES.map((vibe) => {
                    const active = selectedVibes.includes(vibe);
                    return (
                      <button
                        key={vibe}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleVibe(vibe)}
                        className={`inline-flex items-center justify-between gap-2 rounded border min-h-12 px-4 py-2.5 text-[15px] font-semibold text-left transition-colors ${
                          active
                            ? 'border-action bg-action text-white'
                            : 'border-line bg-white text-ink hover:border-action'
                        }`}
                      >
                        <span>{vibe}</span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="block text-base font-semibold text-ink mb-2">
                  Travel interests
                </p>
                <div className="flex flex-wrap gap-2">
                  {TRAVEL_INTERESTS.map((interest) => {
                    const active = formData.interests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleInterest(interest)}
                        className={`inline-flex items-center gap-1.5 rounded border min-h-10 px-3.5 py-2 text-[15px] font-medium transition-colors ${
                          active
                            ? 'border-action bg-pale text-navy font-semibold'
                            : 'border-line bg-white text-ink hover:border-action'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5" />}
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Review & create */}
          {step === 4 && (
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="ct-display text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.05] text-ink outline-none">
                You’ve reached the top
              </h2>
              <p className="mt-3 max-w-[60ch] text-base text-muted">
                Check the details, then create the trip. Wanderly drafts an itinerary and a packing list from them, and you can change both.
              </p>
              <dl className="ct-review">
                {[
                  ['Trip', 1, <>{formData.name}<span className="block font-medium text-muted">{formData.startingLocation} to {formData.destination}, {formatDateRange(formData.startDate, formData.endDate)}</span></>],
                  ['Crew', 2, formData.invitedEmails.length > 0
                    ? <>You and {formData.invitedEmails.join(', ')}</>
                    : <>You, with room for {formData.memberCount} in the group</>],
                  ['Budget', 3, <>{formatCurrency(formData.budgetPerPerson)} per person</>],
                  ['Vibe', 3, formData.vibe],
                  ['Interests', 3, formData.interests.join(', ') || 'None chosen'],
                ].map(([term, target, value]) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>{value}</dd>
                    <dd className="ct-change">
                      <button type="button" onClick={() => goToStep(target)} disabled={isSubmitting} aria-label={`Change ${term.toLowerCase()}`}>Change</button>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {step === 4 && isSubmitting && (
            <div role="status" aria-live="polite" className="mt-5 flex items-start gap-3 rounded border border-action/20 bg-action/5 px-4 py-3.5">
              <div className="mt-0.5 h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-action border-t-transparent" />
              <p className="text-sm leading-5 text-muted">{generationStatus}</p>
            </div>
          )}

          {stepError && !budgetRecommendation && (
            <p role="alert" className="mt-4 rounded bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-600">
              {stepError}
            </p>
          )}

          {budgetRecommendation && (
            <div role="alert" className="mt-5 space-y-4 rounded border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-950">
              <div>
                <p className="font-bold">This trip needs a higher budget</p>
                <p className="mt-1 text-xs leading-5 text-amber-900">{stepError}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded bg-white px-3 py-2.5">
                  <p className="text-xs font-bold text-muted">Entered budget / person</p>
                  <p className="mt-1 font-semibold">{formatCurrency(budgetRecommendation.enteredBudgetINR)}</p>
                </div>
                <div className="rounded bg-white px-3 py-2.5">
                  <p className="text-xs font-bold text-muted">Estimated minimum / person</p>
                  <p className="mt-1 font-semibold">{formatCurrency(budgetRecommendation.estimatedMinimumRequiredBudgetINR)}</p>
                </div>
                <div className="rounded bg-white px-3 py-2.5">
                  <p className="text-xs font-bold text-muted">Recommended budget / person</p>
                  <p className="mt-1 font-semibold">{formatCurrency(budgetRecommendation.recommendedBudgetINR)}</p>
                </div>
              </div>
              <p className="text-xs leading-5 text-amber-900">{budgetRecommendation.explanation}</p>
              {budgetRecommendation.breakdownPerPersonINR && (
                <p className="text-xs text-amber-900">
                  Estimated total includes {Object.entries(budgetRecommendation.breakdownPerPersonINR)
                    .map(([category, amount]) => `${category}: ${formatCurrency(amount)}`)
                    .join(' · ')} per person.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {budgetRecommendation.recommendedBudgetINR > budgetRecommendation.enteredBudgetINR &&
                budgetRecommendation.recommendedBudgetINR <= MAX_BUDGET ? (
                  <>
                    <Button
                      type="button"
                      onClick={() => {
                        const updatedFormData = {
                          ...formData,
                          budgetPerPerson: budgetRecommendation.recommendedBudgetINR,
                        };
                        setFormData(updatedFormData);
                        setBudgetRecommendation(null);
                        handleCreateTrip(updatedFormData);
                      }}
                      disabled={isSubmitting}
                      iconLeft={<RotateCw className="h-4 w-4" />}
                    >
                      Increase budget and retry
                    </Button>
                    <p className="text-xs text-amber-900">Your budget only changes if you choose this option.</p>
                  </>
                ) : (
                  <p className="text-xs font-medium text-amber-950">
                    This estimate is at or above Wanderly’s maximum supported budget. Shorten the trip or choose a less costly destination, then retry.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="mt-8 flex items-center justify-between border-t border-line pt-5">
            {step > 1 ? (
              <Button
                variant="outline"
                onClick={handleBack}
                disabled={isSubmitting && step !== 4}
                iconLeft={<ArrowLeft className="h-4 w-4" />}
              >
                Back
              </Button>
            ) : (
              <Button variant="ghost" onClick={handleCancel} disabled={isSubmitting}>
                Cancel
              </Button>
            )}

            {step < 4 ? (
              <Button variant="sunrise" size="lg" onClick={handleNext} disabled={isSubmitting || isInviting} iconRight={<ArrowRight className="h-4 w-4" />}>
                {isSubmitting ? 'Saving...' : 'Continue'}
              </Button>
            ) : (
              <Button
                onClick={() => handleCreateTrip()}
                variant="sunrise"
                size="lg"
                disabled={isSubmitting}
                iconRight={<ArrowRight className="h-4 w-4" />}
              >
                {isSubmitting ? 'Creating trip...' : hasGenerationFailed ? 'Retry generation' : 'Create trip'}
              </Button>
            )}
          </div>
        </div>
        </div>
      </div>
      </div>
    </AppLayout>
  );
}