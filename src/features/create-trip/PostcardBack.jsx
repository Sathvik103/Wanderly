import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import Goat from './Goat';
import Postmark from './Postmark';
import { StampFace } from './Stamps';
import { nightsBetween, nightsLabel, placeFor, sceneFor, shortDate, shortName, stampPhoto } from './scenes';

/** Invitations are tied to each friend's Gmail, so the link opens their own invitations. */
const inviteLink = () => `${window.location.origin}/trips?tab=invitations`;

function InviteLink({ invited, onInvite }) {
  const field = useRef(null);
  const timer = useRef(0);
  const [status, setStatus] = useState('');
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink());
      setStatus('Copied');
    } catch {
      field.current.focus();
      field.current.select();
      setStatus('Press Ctrl+C');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(''), 2400);
  };

  if (!invited) {
    return (
      <div className="ct-invite">
        <p>Nobody is invited yet. Add friends by email and their invite link appears here.</p>
        <button type="button" onClick={onInvite} className="ct-copy mt-2.5">Invite friends</button>
      </div>
    );
  }

  return (
    <div className="ct-invite">
      <label htmlFor="invite-link" className="font-semibold text-ink">Invite link</label>
      <div className="mt-1.5 flex gap-2">
        <input ref={field} id="invite-link" readOnly value={inviteLink()} onFocus={(event) => event.target.select()} className="min-w-0 flex-1 truncate rounded border border-[#8ba3bb] bg-white px-3 text-[15px] text-ink" />
        <button type="button" onClick={copy} className="ct-copy">
          {status === 'Copied' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span aria-live="polite">{status || 'Copy'}</span>
        </button>
      </div>
      <p className="mt-2">For the {invited === 1 ? 'friend' : `${invited} friends`} you invited. They sign in with that Gmail address to join.</p>
    </div>
  );
}

/** The written side: the trip in four lines, and the way in for everyone else. */
export default function PostcardBack({ form, onInvite }) {
  const place = placeFor(form.destination);
  const nights = nightsBetween(form.startDate, form.endDate);
  const members = Number(form.memberCount) || 1;
  const city = form.destination.split(',')[0].trim();
  const image = place ? stampPhoto(place) : sceneFor(form.destination);

  return (
    <div className="ct-back">
      <img src="/images/wanderly-logo.svg" alt="" width="44" height="44" className="h-11 w-11" />
      <span aria-hidden="true" className="ct-back-stamp">
        <StampFace image={image} name={place ? shortName(place) : city}>{!image && <Goat className="ct-stamp-goat" />}</StampFace>
      </span>
      <span aria-hidden="true"><Postmark start={form.startDate} end={form.endDate} /></span>
      <h3 className="ct-display ct-back-name">{form.name}</h3>
      <dl className="ct-lines">
        <div><dt>From</dt><dd>{form.startingLocation}</dd></div>
        <div><dt>To</dt><dd>{form.destination}</dd></div>
        <div><dt>When</dt><dd className="tnum">{shortDate(form.startDate)} to {shortDate(form.endDate, true)}, {nightsLabel(nights).toLowerCase()}</dd></div>
        <div><dt>Who</dt><dd className="tnum">{members} {members === 1 ? 'traveller' : 'travellers'}</dd></div>
      </dl>
      <InviteLink invited={form.invitedEmails.length} onInvite={onInvite} />
    </div>
  );
}
