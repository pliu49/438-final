// Push reminders: browsers subscribe, sync the events they saved, and the API sends a
// notification a chosen number of minutes before each one starts.
//
// Uses the Web Push standard (VAPID keys) through the web-push package, so no Firebase
// project or other account is needed. Set PUSH_DRY_RUN=1 to log reminders instead of sending them.
import { readFile, rename, writeFile } from 'node:fs/promises';
import webpush from 'web-push';
import { dataFile } from './dataDir.js';
import { seattleIsoToDate, formatTime } from '../src/utils/dates.js';

const KEYS_FILE = dataFile('vapid-keys.json');
const STORE_FILE = dataFile('push-reminders.json');
const CHECK_EVERY_MS = 30 * 1000;
const MAX_EVENTS = 200;
const LEAD_TIMES = [15, 60, 180, 1440]; // minutes: 15 min, 1 hour, 3 hours, 1 day
const DRY_RUN = process.env.PUSH_DRY_RUN === '1';

// ---------- VAPID keys: from .env, else generated once and kept in server/data ----------
// Values pasted into a host's settings often pick up spaces, line breaks or quotes.
const cleanKey = (value) => (value ?? '').replace(/[\s"']/g, '');

// "you@uw.edu" -> "mailto:you@uw.edu"; a value that's already mailto: or https: is kept.
function vapidSubject() {
  const value = (process.env.VAPID_SUBJECT ?? '').trim();
  if (!value) return 'mailto:seattle-scout@example.com';
  return /^(mailto:|https:\/\/)/.test(value) ? value : `mailto:${value}`;
}

async function loadKeys() {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return { publicKey: cleanKey(process.env.VAPID_PUBLIC_KEY), privateKey: cleanKey(process.env.VAPID_PRIVATE_KEY) };
  }
  try {
    return JSON.parse(await readFile(KEYS_FILE, 'utf8'));
  } catch {
    const keys = webpush.generateVAPIDKeys();
    await writeFile(KEYS_FILE, `${JSON.stringify(keys, null, 2)}\n`);
    console.log(`Created push keys in ${KEYS_FILE} (keep this file private).`);
    return keys;
  }
}

// ---------- Store: { [subscription endpoint]: { subscription, minutesBefore, reminders: [...] } } ----------
async function readStore() {
  try {
    return JSON.parse(await readFile(STORE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

// Writes go one at a time so two requests can't overwrite each other's changes.
let writing = Promise.resolve();
function updateStore(change) {
  writing = writing.then(async () => {
    const store = await readStore();
    const result = await change(store);
    const temp = dataFile('push-reminders.tmp.json');
    await writeFile(temp, `${JSON.stringify(store, null, 2)}\n`);
    await rename(temp, STORE_FILE);
    return result;
  });
  return writing;
}

// ---------- Validation ----------
function readSubscription(value) {
  const ok =
    value &&
    typeof value.endpoint === 'string' &&
    /^https:\/\//.test(value.endpoint) &&
    typeof value.keys?.p256dh === 'string' &&
    typeof value.keys?.auth === 'string';
  return ok ? { endpoint: value.endpoint, keys: { p256dh: value.keys.p256dh, auth: value.keys.auth } } : null;
}

const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

function readEvents(list) {
  if (!Array.isArray(list)) return null;
  return list.slice(0, MAX_EVENTS).flatMap((event) => {
    if (typeof event?.id !== 'string' || typeof event.title !== 'string') return [];
    if (typeof event.startsAt !== 'string' || !LOCAL_DATETIME.test(event.startsAt)) return [];
    return [
      {
        id: event.id.slice(0, 100),
        title: event.title.slice(0, 120),
        startsAt: event.startsAt,
        allDay: Boolean(event.allDay),
        venueName: typeof event.venueName === 'string' ? event.venueName.slice(0, 120) : '',
      },
    ];
  });
}

// ---------- Sending ----------
async function send(subscription, payload) {
  if (DRY_RUN) {
    console.log(`[push dry run] ${payload.title} — ${payload.body}`);
    return 'sent';
  }
  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload), { TTL: 3600 });
    return 'sent';
  } catch (error) {
    // 404/410: the browser unsubscribed or the subscription expired.
    if (error.statusCode === 404 || error.statusCode === 410) return 'gone';
    console.error(`Push failed (${error.statusCode ?? error.message})`);
    return 'failed';
  }
}

function reminderPayload(reminder) {
  const when = reminder.allDay ? 'Today' : `Starts at ${formatTime(reminder.startsAt)}`;
  return {
    title: `Coming up: ${reminder.title}`,
    body: [when, reminder.venueName].filter(Boolean).join(' · '),
    url: `/events/${encodeURIComponent(reminder.eventId)}`,
    tag: `reminder-${reminder.eventId}`,
  };
}

// All-day events remind at 9 AM on the day instead of before midnight.
function sendTimeFor(event, minutesBefore) {
  if (event.allDay) return seattleIsoToDate(`${event.startsAt.slice(0, 10)}T09:00:00`).getTime();
  return seattleIsoToDate(event.startsAt).getTime() - minutesBefore * 60 * 1000;
}

async function sendDueReminders() {
  const now = Date.now();
  const store = await readStore();
  const due = [];
  Object.values(store).forEach((entry) => {
    entry.reminders.forEach((reminder) => {
      if (!reminder.sent && reminder.sendAt <= now) due.push({ entry, reminder });
    });
  });
  if (due.length === 0) return;

  const results = [];
  for (const { entry, reminder } of due) {
    results.push({ endpoint: entry.subscription.endpoint, eventId: reminder.eventId, status: await send(entry.subscription, reminderPayload(reminder)) });
  }
  await updateStore((latest) => {
    results.forEach(({ endpoint, eventId, status }) => {
      if (!latest[endpoint]) return;
      if (status === 'gone') {
        delete latest[endpoint];
        return;
      }
      const reminder = latest[endpoint].reminders.find((item) => item.eventId === eventId);
      if (reminder && status === 'sent') reminder.sent = true;
    });
    // Forget reminders for events that started over a day ago.
    Object.values(latest).forEach((entry) => {
      entry.reminders = entry.reminders.filter((item) => seattleIsoToDate(item.startsAt).getTime() > now - 86400000);
    });
  });
}

// ---------- Routes ----------
export async function setUpPush(app) {
  const keys = await loadKeys();
  try {
    webpush.setVapidDetails(vapidSubject(), keys.publicKey, keys.privateKey);
  } catch (error) {
    // A bad key turns reminders off; it must not stop the rest of the site from starting.
    console.error(`Push reminders are OFF: ${error.message}. Check VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT.`);
    app.all('/api/push/*', (req, res) => {
      res.status(503).json({ error: 'Reminders are not available on this server right now.' });
    });
    return;
  }

  // GET /api/push/key — the public key browsers need to subscribe.
  app.get('/api/push/key', (req, res) => {
    res.json({ publicKey: keys.publicKey, leadTimes: LEAD_TIMES });
  });

  // PUT /api/push/reminders — replace this browser's reminders.
  // Body: { subscription, minutesBefore, events: [{ id, title, startsAt, allDay, venueName }] }
  app.put('/api/push/reminders', async (req, res) => {
    const subscription = readSubscription(req.body?.subscription);
    const minutesBefore = Number(req.body?.minutesBefore);
    const events = readEvents(req.body?.events);
    if (!subscription) {
      res.status(400).json({ error: 'A push subscription with an https endpoint and keys is required.' });
      return;
    }
    if (!LEAD_TIMES.includes(minutesBefore)) {
      res.status(400).json({ error: `minutesBefore must be one of ${LEAD_TIMES.join(', ')}.` });
      return;
    }
    if (!events) {
      res.status(400).json({ error: 'events must be a list.' });
      return;
    }
    const now = Date.now();
    const scheduled = await updateStore((store) => {
      const previous = store[subscription.endpoint]?.reminders ?? [];
      const reminders = events
        .map((event) => ({
          eventId: event.id,
          title: event.title,
          startsAt: event.startsAt,
          allDay: event.allDay,
          venueName: event.venueName,
          sendAt: sendTimeFor(event, minutesBefore),
        }))
        // Skip events whose reminder time has already passed: a late surprise isn't useful.
        .filter((reminder) => reminder.sendAt > now - CHECK_EVERY_MS)
        .map((reminder) => ({
          ...reminder,
          sent: previous.some((old) => old.eventId === reminder.eventId && old.sendAt === reminder.sendAt && old.sent),
        }));
      store[subscription.endpoint] = { subscription, minutesBefore, reminders };
      return reminders.filter((reminder) => !reminder.sent).length;
    });
    res.json({ ok: true, scheduled });
  });

  // DELETE /api/push/reminders — stop all reminders for a browser. Body: { endpoint }
  app.delete('/api/push/reminders', async (req, res) => {
    const endpoint = req.body?.endpoint;
    if (typeof endpoint !== 'string') {
      res.status(400).json({ error: 'endpoint is required.' });
      return;
    }
    await updateStore((store) => {
      delete store[endpoint];
    });
    res.status(204).end();
  });

  // POST /api/push/test — send one notification now, to check notifications work. Body: { subscription }
  app.post('/api/push/test', async (req, res) => {
    const subscription = readSubscription(req.body?.subscription);
    if (!subscription) {
      res.status(400).json({ error: 'A push subscription is required.' });
      return;
    }
    const status = await send(subscription, {
      title: 'Seattle Scout reminders are on',
      body: "You'll get a notification before your saved events.",
      url: '/plans',
      tag: 'test',
    });
    if (status === 'sent') res.json({ ok: true });
    else res.status(502).json({ error: status === 'gone' ? 'This browser is no longer subscribed.' : 'The push service did not accept the notification.' });
  });

  setInterval(() => sendDueReminders().catch((error) => console.error('Reminder check failed:', error)), CHECK_EVERY_MS);
  sendDueReminders().catch(() => {});
}
