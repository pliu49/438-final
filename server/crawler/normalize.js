import { createHash } from 'node:crypto';
import { categorizeText } from '../../src/utils/categories.js';
import { ONLINE_WORDS, VENUES, findVenue } from './venues.js';

const TIME_ZONE = 'America/Los_Angeles';
const DESCRIPTION_LIMIT = 600;

// A Date -> "2026-12-20T19:30:00" in Seattle time, the shape the app uses everywhere.
const localParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
export function toSeattleIso(date) {
  const parts = Object.fromEntries(localParts.formatToParts(date).map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
}

// iCal text fields can be plain strings or { val, params } objects.
const textOf = (value) => (typeof value === 'string' ? value : value?.val ?? '');

function cleanDescription(raw) {
  const text = textOf(raw)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > DESCRIPTION_LIMIT ? `${text.slice(0, DESCRIPTION_LIMIT - 1)}…` : text;
}

const categoriesOf = (event) => {
  const value = event.categories;
  if (!value) return [];
  return (Array.isArray(value) ? value : [value]).map(textOf).filter(Boolean);
};

const urlOf = (event) => {
  const url = textOf(event.url);
  return /^https?:\/\//.test(url) ? url : null;
};

// One iCal VEVENT occurrence -> an app event, or { skip: reason } when it can't be shown.
export function normalizeEvent(event, start, allDay, source) {
  const title = textOf(event.summary).trim();
  if (!title) return { skip: 'no title' };

  const location = textOf(event.location).trim();
  const description = cleanDescription(event.description);
  const lowerLocation = location.toLowerCase();
  if (ONLINE_WORDS.some((word) => lowerLocation.includes(word))) return { skip: 'online' };

  // Coordinates: the feed's own GEO field first, then the venue table, then the source's fallback venue.
  let venueName = location.split(',')[0].trim();
  let city = 'Seattle';
  let lat = null;
  let lng = null;
  const geo = event.geo;
  const venue = findVenue(location);
  if (geo && Number.isFinite(Number(geo.lat)) && Number.isFinite(Number(geo.lon))) {
    lat = Number(geo.lat);
    lng = Number(geo.lon);
  } else if (venue) {
    ({ lat, lng, city } = venue);
    venueName = venue.name;
  } else if (source.fallbackVenue && VENUES[source.fallbackVenue]) {
    const fallback = VENUES[source.fallbackVenue];
    ({ lat, lng, city } = fallback);
    if (!venueName) venueName = fallback.name;
  } else {
    return { skip: 'unknown venue', location };
  }

  // Category from the feed's own categories and title first; the description only breaks a tie with "Other".
  let category = categorizeText(...categoriesOf(event), title);
  if (category === 'Other') category = categorizeText(description);

  const uid = textOf(event.uid) || `${title}|${location}`;
  // An all-day event's date is its calendar day, with no time to convert.
  const startsAt = allDay
    ? `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}T00:00:00`
    : toSeattleIso(start);
  const hash = createHash('sha1').update(`${uid}|${startsAt}`).digest('hex').slice(0, 12);

  return {
    event: {
      id: `${source.id}-${hash}`,
      source: source.id,
      sourceName: source.name,
      title,
      startsAt,
      allDay,
      venueName: venueName || 'See event page',
      city,
      lat,
      lng,
      category,
      price: source.price,
      url: urlOf(event),
      description,
      image: null,
      performers: [],
    },
  };
}
