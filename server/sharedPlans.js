import { randomBytes } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { CATEGORIES } from '../src/utils/categories.js';

// Shared plan lists: a snapshot of someone's saved events behind a short random id, so a friend
// can open the list without signing in. Kept in a JSON file like community events.
const FILE = new URL('./data/shared-plans.json', import.meta.url);
const MAX_EVENTS = 50;
const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

async function readAll() {
  try {
    return JSON.parse(await readFile(FILE, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

let writing = Promise.resolve();
function update(change) {
  writing = writing.then(async () => {
    const all = await readAll();
    const result = change(all);
    const temp = new URL('./data/shared-plans.tmp.json', import.meta.url);
    await writeFile(temp, `${JSON.stringify(all, null, 2)}\n`);
    await rename(temp, FILE);
    return result;
  });
  return writing;
}

const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const number = (value) => (Number.isFinite(Number(value)) && value !== null && value !== '' ? Number(value) : null);

// Keeps only the fields a shared list needs, from events the browser sends.
function cleanEvent(event) {
  if (typeof event?.id !== 'string' || !text(event.title, 120)) return null;
  if (typeof event.startsAt !== 'string' || !LOCAL_DATETIME.test(event.startsAt)) return null;
  const lat = number(event.lat);
  const lng = number(event.lng);
  const url = text(event.url, 500);
  return {
    id: event.id.slice(0, 100),
    source: text(event.source, 40) || 'shared',
    title: text(event.title, 120),
    startsAt: event.startsAt,
    allDay: Boolean(event.allDay),
    venueName: text(event.venueName, 120),
    city: text(event.city, 60),
    lat,
    lng,
    category: CATEGORIES.includes(event.category) ? event.category : 'Other',
    price: number(event.price),
    url: /^https?:\/\//.test(url) ? url : null,
    image: null,
    performers: [],
  };
}

// Returns { id } for a new shared list, or { errors } when nothing valid was sent.
export async function createSharedPlan(body) {
  const events = (Array.isArray(body?.events) ? body.events : []).slice(0, MAX_EVENTS).map(cleanEvent).filter(Boolean);
  if (events.length === 0) return { errors: ['Send at least one event with an id, title and startsAt.'] };
  const plan = {
    title: text(body.title, 80) || 'My Seattle Scout plans',
    createdAt: new Date().toISOString(),
    events: events.sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
  };
  const id = randomBytes(6).toString('base64url');
  await update((all) => {
    all[id] = plan;
  });
  return { id, plan };
}

export async function getSharedPlan(id) {
  return (await readAll())[id] ?? null;
}
