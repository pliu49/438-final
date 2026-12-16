import 'dotenv/config';
import express from 'express';
import { readCrawled } from './crawledStore.js';
import { getSampleEvents } from './sampleEvents.js';
import { addCommunityEvent, getCommunityEvent, listCommunityEvents } from './communityStore.js';
import { validateNewEvent } from './validate.js';
import { haversineMiles } from '../src/utils/distance.js';
import { toLocalIso } from '../src/utils/dates.js';
import { buildCalendarFile, calendarFileName } from '../src/utils/calendarExport.js';
import { setUpPush } from './push.js';
import { createSharedPlan, getSharedPlan } from './sharedPlans.js';
import { registerSharePreviews } from './sharePreview.js';
import { scheduleCrawls } from './scheduledCrawl.js';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 3001;
const MAX_RANGE_MILES = 100;

const app = express();
// Hosts like Render sit behind a proxy that handles https; trust it so req.protocol is "https"
// and share-preview links come out right.
app.set('trust proxy', 1);
app.use(express.json());

// Crawled events, or the sample events until the crawler has saved some.
async function providerEvents() {
  const crawled = await readCrawled();
  if (crawled.events.length > 0) return { events: crawled.events, isSample: false, crawled };
  return { events: getSampleEvents(), isSample: true, crawled };
}

// Quick check that the API is up, and where its events come from.
app.get('/api/health', async (req, res) => {
  const { isSample, crawled } = await providerEvents();
  res.json({
    ok: true,
    provider: isSample ? 'sample' : 'crawled',
    crawledAt: crawled.crawledAt,
    sources: crawled.sources.map(({ id, name, ok, count, error, crawledAt }) => ({ id, name, ok, count, error, crawledAt })),
  });
});

// GET /api/events?lat=47.6&lng=-122.3&range=50
// Upcoming events near a point: crawled events (or samples before the first crawl) plus community events.
app.get('/api/events', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const range = Math.min(Number(req.query.range) || 50, MAX_RANGE_MILES);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: 'lat and lng query parameters are required numbers.' });
    return;
  }

  try {
    const { events: provided, isSample } = await providerEvents();
    const now = toLocalIso(new Date());
    // An all-day event stays listed for the whole of its day.
    const upcoming = (event) => (event.allDay ? event.startsAt.slice(0, 10) >= now.slice(0, 10) : event.startsAt >= now);
    const nearby = (event) => upcoming(event) && haversineMiles({ lat, lng }, event) <= range;
    const community = await listCommunityEvents();
    const events = [...provided, ...community].filter(nearby).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    res.json({ events, isSample });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not read the saved events.' });
  }
});

// Finds one event by id in whichever store it came from.
async function findEvent(id) {
  if (id.startsWith('community-')) return getCommunityEvent(id);
  if (id.startsWith('sample-')) return getSampleEvents().find((item) => item.id === id) ?? null;
  return (await readCrawled()).events.find((item) => item.id === id) ?? null;
}

// GET /api/events/:id/calendar.ics — the event as a calendar file to import.
app.get('/api/events/:id/calendar.ics', async (req, res) => {
  try {
    const event = await findEvent(req.params.id);
    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.set('Content-Type', 'text/calendar; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="${calendarFileName(event.title)}"`);
    res.send(buildCalendarFile([event], { name: event.title }));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not read the saved events.' });
  }
});

// GET /api/events/:id — one event from whichever source it came from.
app.get('/api/events/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const event = await findEvent(id);

    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not read the saved events.' });
  }
});

// POST /api/events — add a community event. Body: title, startsAt, venueName, lat, lng, category,
// and optionally city, price, url. Returns the saved event with its new id.
app.post('/api/events', async (req, res) => {
  const { value, errors } = validateNewEvent(req.body ?? {});
  if (errors.length > 0) {
    res.status(400).json({ error: 'Invalid event.', fields: errors });
    return;
  }
  const saved = await addCommunityEvent(value);
  res.status(201).json(saved);
});

// POST /api/plans/share — save a snapshot of someone's plans and return its id. Body: { title?, events }
app.post('/api/plans/share', async (req, res) => {
  const result = await createSharedPlan(req.body);
  if (result.errors) {
    res.status(400).json({ error: result.errors[0] });
    return;
  }
  res.status(201).json({ id: result.id, ...result.plan });
});

// GET /api/plans/shared/:id — a shared plan list.
app.get('/api/plans/shared/:id', async (req, res) => {
  const plan = await getSharedPlan(req.params.id);
  if (!plan) {
    res.status(404).json({ error: 'Shared list not found.' });
    return;
  }
  res.json({ id: req.params.id, ...plan });
});

registerSharePreviews(app, { findEvent, getSharedPlan });

await setUpPush(app);

app.use('/api', (req, res) => {
  res.status(404).json({ error: `No API route for ${req.method} ${req.originalUrl}` });
});

// In production (after npm run build), this server also sends the React app, so the whole site
// has one address. During development Vite serves the app instead and this does nothing.
const DIST = fileURLToPath(new URL('../dist', import.meta.url));
if (existsSync(DIST)) {
  app.use(express.static(DIST));
  // App pages like /plans or /events/abc are React routes: answer them with index.html.
  app.get('*', (req, res) => res.sendFile(`${DIST}/index.html`));
}

app.listen(PORT, async () => {
  const { isSample, crawled } = await providerEvents();
  const provider = isSample
    ? 'sample events (run npm run crawl to load real ones)'
    : `${crawled.events.length} crawled events from ${crawled.crawledAt}`;
  console.log(`Seattle Scout API on http://localhost:${PORT}, using ${provider}`);
  if (existsSync(DIST)) console.log('Also serving the built app from dist/.');
  scheduleCrawls();
});
