import { CATEGORIES } from '../src/utils/categories.js';

const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// Checks a POST /api/events body. Returns the cleaned event fields and a list of problems.
export function validateNewEvent(body) {
  const errors = [];
  const title = text(body.title);
  const venueName = text(body.venueName);
  const city = text(body.city);
  const url = text(body.url);
  const startsAt = text(body.startsAt);
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  const price = body.price === undefined || body.price === null || body.price === '' ? null : Number(body.price);

  if (!title || title.length > 120) errors.push({ field: 'title', message: 'Required, up to 120 characters.' });
  if (!venueName) errors.push({ field: 'venueName', message: 'Required.' });
  if (!LOCAL_DATETIME.test(startsAt) || Number.isNaN(Date.parse(startsAt))) {
    errors.push({ field: 'startsAt', message: 'Use local time like 2026-12-20T19:30.' });
  }
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) errors.push({ field: 'lat', message: 'A latitude number.' });
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) errors.push({ field: 'lng', message: 'A longitude number.' });
  if (!CATEGORIES.includes(body.category)) {
    errors.push({ field: 'category', message: `One of: ${CATEGORIES.join(', ')}.` });
  }
  if (price !== null && (!Number.isFinite(price) || price < 0)) {
    errors.push({ field: 'price', message: 'A number of dollars, 0 or more, or leave it out.' });
  }
  if (url && !/^https?:\/\//.test(url)) errors.push({ field: 'url', message: 'Must start with http:// or https://.' });

  const value = {
    title,
    startsAt: startsAt.length === 16 ? `${startsAt}:00` : startsAt,
    venueName,
    city,
    lat,
    lng,
    category: body.category,
    price,
    url: url || null,
  };
  return { value, errors };
}
