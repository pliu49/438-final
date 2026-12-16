// Turns events into calendar files (.ics) that Apple Calendar, Google Calendar and Outlook import,
// and into "add to Google Calendar" links. Used by the web app and by the API.
import { SEATTLE_TIME_ZONE } from './dates.js';

const DEFAULT_LENGTH_HOURS = 2; // feeds rarely give an end time
const REMINDER_MINUTES = 60;

// Seattle's daylight-saving rules, so calendar apps place the times correctly.
const SEATTLE_VTIMEZONE = [
  'BEGIN:VTIMEZONE',
  `TZID:${SEATTLE_TIME_ZONE}`,
  'BEGIN:STANDARD',
  'DTSTART:19701101T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU',
  'TZOFFSETFROM:-0700',
  'TZOFFSETTO:-0800',
  'TZNAME:PST',
  'END:STANDARD',
  'BEGIN:DAYLIGHT',
  'DTSTART:19700308T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU',
  'TZOFFSETFROM:-0800',
  'TZOFFSETTO:-0700',
  'TZNAME:PDT',
  'END:DAYLIGHT',
  'END:VTIMEZONE',
];

const pad = (n) => String(n).padStart(2, '0');

// Wall-clock arithmetic on "YYYY-MM-DDTHH:MM:SS" without touching time zones.
function addToLocal(iso, { hours = 0, days = 0 }) {
  const [datePart, timePart = '00:00:00'] = iso.split('T');
  const [y, mo, d] = datePart.split('-').map(Number);
  const [h, mi, s = 0] = timePart.split(':').map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d + days, h + hours, mi, s));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}T${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`;
}

const compactDateTime = (iso) => iso.replace(/[-:]/g, '').slice(0, 15); // 20261220T193000
const compactDate = (iso) => iso.slice(0, 10).replace(/-/g, ''); // 20261220

const utcStamp = (date) => `${date.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;

// RFC 5545 text escaping.
const escapeText = (text) =>
  String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');

// Lines longer than 75 bytes are folded onto continuation lines that start with a space.
const encoder = new TextEncoder();
function foldLine(line) {
  if (encoder.encode(line).length <= 75) return line;
  const pieces = [];
  let current = '';
  for (const char of line) {
    const limit = pieces.length === 0 ? 75 : 74; // continuation lines lose a byte to the leading space
    if (encoder.encode(current + char).length > limit) {
      pieces.push(current);
      current = char;
    } else {
      current += char;
    }
  }
  pieces.push(current);
  return pieces.join('\r\n ');
}

const locationOf = (event) => [event.venueName, event.city].filter(Boolean).join(', ');

function detailsOf(event) {
  return [event.description, event.url && `More info: ${event.url}`, 'Saved from Seattle Scout']
    .filter(Boolean)
    .join('\n\n');
}

function eventLines(event, now) {
  const lines = ['BEGIN:VEVENT', `UID:${event.id}@seattle-scout`, `DTSTAMP:${utcStamp(now)}`];
  if (event.allDay) {
    lines.push(`DTSTART;VALUE=DATE:${compactDate(event.startsAt)}`);
    lines.push(`DTEND;VALUE=DATE:${compactDate(addToLocal(event.startsAt, { days: 1 }))}`);
  } else {
    lines.push(`DTSTART;TZID=${SEATTLE_TIME_ZONE}:${compactDateTime(event.startsAt)}`);
    lines.push(
      `DTEND;TZID=${SEATTLE_TIME_ZONE}:${compactDateTime(addToLocal(event.startsAt, { hours: DEFAULT_LENGTH_HOURS }))}`,
    );
  }
  lines.push(`SUMMARY:${escapeText(event.title)}`);
  const location = locationOf(event);
  if (location) lines.push(`LOCATION:${escapeText(location)}`);
  lines.push(`DESCRIPTION:${escapeText(detailsOf(event))}`);
  if (event.url) lines.push(`URL:${event.url}`);
  if (Number.isFinite(event.lat) && Number.isFinite(event.lng)) lines.push(`GEO:${event.lat};${event.lng}`);
  if (!event.allDay) {
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(event.title)}`,
      `TRIGGER:-PT${REMINDER_MINUTES}M`,
      'END:VALARM',
    );
  }
  lines.push('END:VEVENT');
  return lines;
}

// One or more events -> the text of an .ics file.
export function buildCalendarFile(events, { name = 'Seattle Scout', now = new Date() } = {}) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Seattle Scout//Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(name)}`,
    `X-WR-TIMEZONE:${SEATTLE_TIME_ZONE}`,
    ...SEATTLE_VTIMEZONE,
    ...events.flatMap((event) => eventLines(event, now)),
    'END:VCALENDAR',
  ];
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}

// A link that opens Google Calendar's "add event" screen filled in with this event.
export function googleCalendarUrl(event) {
  const dates = event.allDay
    ? `${compactDate(event.startsAt)}/${compactDate(addToLocal(event.startsAt, { days: 1 }))}`
    : `${compactDateTime(event.startsAt)}/${compactDateTime(addToLocal(event.startsAt, { hours: DEFAULT_LENGTH_HOURS }))}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates,
    ctz: SEATTLE_TIME_ZONE,
    details: detailsOf(event),
    location: locationOf(event),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

// A safe file name from a title: "Jazz Night!" -> "jazz-night.ics"
export const calendarFileName = (title) =>
  `${String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'event'}.ics`;
