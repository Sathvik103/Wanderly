import * as sample from './sampleData.js';
import { buildTransport, withBudget } from './transport.js';

/**
 * A pretend backend for the demo build (`npm run demo`, `npm run build:demo`). It runs entirely
 * in the visitor's browser: any email and password opens it, nothing is sent anywhere, and
 * changes last until the tab is closed. Normal builds leave this file out.
 */
const STORAGE_KEY = 'wanderly_demo_4';

const loadState = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    if (saved?.trips) return saved;
  } catch {
    // Unreadable or blocked storage: start from the samples.
  }
  const { trips, user, invitations, sentInvitations } = sample;
  return structuredClone({ trips, user, invitations, sentInvitations });
};

const saveState = () => {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage is full or blocked: changes last until the page reloads.
  }
};

const state = loadState();
const { trips, user, invitations, sentInvitations } = state;
const { members } = sample;
const TRIP_TEMPLATE = sample.blankTrip;
const newId = (prefix) => `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)}`;
const NEEDS_BACKEND = { status: 503, body: { message: 'This part needs the real backend, so it is off in the demo.' } };

const createTrip = (details, status) => {
  const id = newId('trip');
  trips[id] = {
    ...structuredClone(TRIP_TEMPLATE),
    ...details,
    id,
    status,
    expectedMembers: details.memberCount || details.expectedMembers || 1,
    invitations: [],
  };
  return trips[id];
};

const toggleVote = (place, vote) => {
  const counts = { like: 'likes', dislike: 'dislikes' };
  if (place.userVote) place[counts[place.userVote]] -= 1;
  place.userVote = place.userVote === vote ? null : vote;
  if (place.userVote) place[counts[place.userVote]] += 1;
};

/** Everything under /trips/:id. Returns a body, or nothing when the route is unknown. */
function tripRoute(trip, method, path, body) {
  const [area, itemId, action] = path.split('/');
  const whole = () => ({ trip, invitations: trip.invitations || (trip.id === 't1' ? sentInvitations : []) });
  const itinerary = (status) => {
    trip.itineraryMeta = { ...trip.itineraryMeta, status };
    return whole();
  };

  switch (area) {
    case '':
      if (method === 'DELETE') delete trips[trip.id];
      if (method === 'PATCH') Object.assign(trip, body);
      return whole();
    case 'draft':
      if (method === 'DELETE') delete trips[trip.id];
      else Object.assign(trip, body, { id: trip.id });
      return whole();
    case 'finalize':
      Object.assign(trip, body, { id: trip.id, status: 'Planning', expectedMembers: body.memberCount || trip.expectedMembers });
      return whole();
    case 'archive':
      trip.status = 'Completed';
      return whole();
    case 'duplicate':
      return { trip: createTrip({ ...structuredClone(trip), ...body }, 'Planning') };
    case 'invitations': {
      const list = (trip.invitations ??= trip.id === 't1' ? sentInvitations : []);
      if (!itemId) {
        const invitation = { id: newId('sent'), email: body.email, status: 'Pending', deliveryStatus: 'sent', expiresAt: '2030-01-01T00:00:00Z' };
        list.push(invitation);
        return { invitation };
      }
      if (method === 'DELETE') trip.invitations = list.filter((item) => item.id !== itemId);
      return { invitation: list.find((item) => item.id === itemId) };
    }
    case 'preferences': {
      const me = trip.members[0] || members[0];
      if (method === 'PUT') Object.assign(me, body, { preferencesSubmitted: true });
      return { preferences: me, trip };
    }
    case 'voting-places':
      if (action === 'vote') toggleVote(trip.votingPlaces.find((place) => place.id === itemId), body.vote);
      else trip.votingPlaces.push({ id: newId('place'), likes: 0, dislikes: 0, ...body });
      return whole();
    case 'expenses': {
      if (!itemId && method === 'POST') trip.expenses.push({ id: newId('expense'), ...body });
      if (method === 'PATCH') Object.assign(trip.expenses.find((item) => item.id === itemId), body);
      if (method === 'DELETE') trip.expenses = trip.expenses.filter((item) => item.id !== itemId);
      return { trip, expenses: trip.expenses, expense: trip.expenses.find((item) => item.id === itemId) || trip.expenses.at(-1) };
    }
    case 'packing':
      if (itemId === 'refresh') return whole();
      if (!itemId) trip.packingList.push({ id: newId('item'), source: 'user', packed: false, ...body });
      else if (method === 'DELETE') trip.packingList = trip.packingList.filter((item) => item.id !== itemId);
      else Object.assign(trip.packingList.find((item) => item.id === itemId), body);
      return whole();
    case 'itinerary':
      if (itemId === 'approve') {
        const approvedBy = [...new Set([...(trip.itineraryMeta?.approvedBy || []), user.id])];
        trip.itineraryMeta = { ...trip.itineraryMeta, approvedBy };
        return approvedBy.length >= trip.members.length ? itinerary('Finalized') : whole();
      }
      if (itemId === 'reopen') return itinerary('Group Personalized');
      if (itemId === 'weather-impact') {
        return { weatherSummary: 'Showers on day 2', days: [], affected: [], impacts: [], overallRisk: 'moderate', summary: 'Rain on day 2 may slow the root bridge walk.' };
      }
      if (itemId === 'activities') {
        const day = trip.itinerary.find((item) => item.day === Number(body.day));
        day?.activities.push({ id: newId('stop'), slot: 'Afternoon', cost: 0, ...body });
        return whole();
      }
      return undefined;
    case 'transportation': {
      if (itemId === 'selection') {
        const key = body.direction === 'return' ? 'selectedReturnOptionId' : 'selectedOutboundOptionId';
        trip.transportationPlan[key] = body.optionId;
        withBudget(trip.transportationPlan);
      } else {
        trip.transportationPlan = buildTransport(trip, itemId === 'vehicle-settings' ? body.vehicleConfig || body : undefined);
      }
      return { trip, transportationPlan: trip.transportationPlan };
    }
    case 'notifications':
      trip.notifications = trip.notifications.map((item) => ({ ...item, read: true }));
      return whole();
    default:
      return undefined;
  }
}

function route(method, path, body, signedIn) {
  if (path === '/auth/me') return signedIn ? { user } : { status: 401, body: { message: 'Not signed in' } };
  if (['/auth/login', '/auth/register', '/auth/google'].includes(path)) return { token: 'demo', user };
  if (path === '/auth/profile') return { user: Object.assign(user, body) };
  if (path.startsWith('/auth/')) return NEEDS_BACKEND;

  if (path === '/invitations') return { invitations };
  const answer = path.match(/^\/invitations\/me\/([^/]+)\/(accept|decline)$/);
  if (answer) {
    const index = invitations.findIndex((item) => item.id === answer[1]);
    const [invitation] = index >= 0 ? invitations.splice(index, 1) : [];
    if (answer[2] === 'decline' || !invitation) return {};
    const { name, destination, startDate, endDate } = invitation.trip;
    const trip = createTrip({ name, destination, startDate, endDate, memberCount: 4 }, 'Planning');
    return { trip, tripId: trip.id };
  }

  if (path === '/trips') return method === 'GET' ? { trips: Object.values(trips) } : { trip: createTrip(body, 'Planning') };
  if (path === '/trips/drafts') return { trip: createTrip(body, 'Draft') };
  const [, id, rest = ''] = path.match(/^\/trips\/([^/]+)\/?(.*)$/) || [];
  if (!id) return NEEDS_BACKEND;
  if (!trips[id]) return { status: 404, body: { message: 'Trip not found' } };
  return tripRoute(trips[id], method, rest, body) || NEEDS_BACKEND;
}

/** The first read of anything takes as long as a real server would; after that it is quick. */
const visited = new Set();
const travelTime = (method, path) => {
  if (method !== 'GET') return 260;
  const known = visited.has(path);
  visited.add(path);
  return known ? 60 : 520;
};

/** Same contract as `request` in src/services/apiClient.js. */
export async function demoRequest(endpoint, options = {}) {
  const path = decodeURIComponent(endpoint.split('?')[0]);
  const body = options.body ? JSON.parse(options.body) : {};
  const signedIn = Boolean(localStorage.getItem('wanderly_token'));
  await new Promise((done) => { setTimeout(done, travelTime(options.method || 'GET', path)); });
  const result = route(options.method || 'GET', path, body, signedIn);

  if (result.status && result.body) {
    const error = new Error(result.body.message);
    error.status = result.status;
    error.payload = result.body;
    throw error;
  }
  saveState();
  // A copy, so the pages never share objects with the demo's own data.
  return structuredClone(result);
}
