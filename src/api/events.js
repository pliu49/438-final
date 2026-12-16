// The app's own API (server/index.js). In development Vite forwards /api to it (see vite.config.js).
export const SEATTLE_CENTER = { lat: 47.6062, lng: -122.3321 };

// Events seen so far, so the detail page can open one without another request.
const cache = new Map();

async function request(path, options) {
  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error('Cannot reach the Seattle Scout API. Is it running? Start everything with npm run dev.');
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error || `API request failed (${response.status}).`);
    error.status = response.status;
    error.fields = body.fields;
    throw error;
  }
  return body;
}

// Upcoming events near a point. Returns { events, isSample }.
export async function fetchEvents({ lat, lng, rangeMiles = 50 }) {
  const params = new URLSearchParams({ lat: String(lat), lng: String(lng), range: String(rangeMiles) });
  const result = await request(`/api/events?${params}`);
  result.events.forEach((event) => cache.set(event.id, event));
  return result;
}

export async function fetchEventById(id) {
  if (cache.has(id)) return cache.get(id);
  try {
    const event = await request(`/api/events/${encodeURIComponent(id)}`);
    cache.set(event.id, event);
    return event;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

// Adds a community event. Throws with error.fields listing problems when the API rejects it.
export async function createEvent(fields) {
  const event = await request('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  });
  cache.set(event.id, event);
  return event;
}

// Saves a snapshot of these events on the API and returns the shared list's id.
export async function shareEventList(events, title) {
  const { id } = await request('/api/plans/share', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, events }),
  });
  return id;
}

export async function fetchSharedPlan(id) {
  try {
    return await request(`/api/plans/shared/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}
