# Seattle Scout

A responsive React app for finding events across Seattle and nearby cities. Events appear on a map and in a filterable list, sorted by distance from you. Signed-in users save events to a My Plans shortlist grouped by day.

The app has two parts:

- **Web app** (`src/`): React, React Router, Leaflet and Firebase, served by Vite.
- **API** (`server/`): a small Express server. It serves events gathered by the crawler, and stores community events that people add.
- **Crawler** (`server/crawler/`): reads public iCal event feeds (UW campus calendar, Seattle Public Library) and saves upcoming events for the API. No outside API keys.

## Run it

```
npm install
cp .env.example .env
npm run dev
```

`npm run dev` starts both: the API on http://localhost:3001 and the web app on the address Vite prints (usually http://localhost:5173). Vite forwards every `/api/...` request to the API.

The app runs with no keys. Until `.env` has real values:

- **Events** are ten made-up sample events from the API (titles start with "Sample:") until you run the crawler, plus any community events you add.
- **Saved plans and profile** are stored in this browser's localStorage.

## Load real events (crawler)

```
npm run crawl
```

The crawler reads each feed in `server/crawler/sources.js`, keeps events in the next 60 days, and saves them to `server/data/crawled-events.json`. The API reads that file on every request, so new events show up without a restart. Run it again whenever you want fresh events (once a day is plenty).

Before the first run:

1. **Library feed:** open https://www.spl.org/Calendar, click **Subscribe**, copy the iCalendar link, and paste it as the `spl` source's `url` in `server/crawler/sources.js`.
2. **UW feed:** the `uw` source already points at `https://www.trumba.com/calendars/sea_campus.ics`. If the crawl reports an error for it, copy the iCal link from https://www.trumba.com/events-calendar/wa/seattle/sea_campus instead.

What the crawler does:

- Checks each site's `robots.txt`, sends a user agent naming the project, and waits 2 seconds between feeds.
- Expands repeating events and skips cancelled ones and online-only ones (they can't go on the map).
- Gets coordinates from the feed's GEO field, else from the venue table in `server/crawler/venues.js`, else the source's fallback (UW events default to the campus center). Events at an unknown place are skipped, and the crawl prints those places so you can add them to `venues.js`.
- Picks a category from the event's words (`src/utils/categories.js`). Library events are marked free.
- If a feed fails, keeps that feed's events from the last good crawl.

Test without the internet: `npm run crawl -- --file uw=path/to/saved.ics`. Crawl one source: `npm run crawl -- --only spl`.

## Calendar and reminders

- **Calendar view:** My Plans has a List / Calendar switch. The calendar shows saved events by month; click a day to list its events.
- **Add to your calendar:** each event page has "Add to calendar (.ics)" (Apple Calendar, Outlook, phone calendars) and "Google Calendar". My Plans has "Download all (.ics)". Files use Seattle time, assume 2 hours when an event has no end time, and include a 1-hour alarm.
- **Push reminders:** on My Plans, "Turn on reminders" asks the browser for permission and subscribes it. The API then sends a notification 15 minutes to 1 day before each saved event, even when the tab is closed (the browser must be running). It uses the Web Push standard through the `web-push` package: the API creates its keys in `server/data/vapid-keys.json` on first start (keep that file private), and stores reminders in `server/data/push-reminders.json`. Reminders work in Chrome, Edge, Firefox and Safari on a Mac on `localhost`, not in private windows; on an iPhone the site has to be added to the Home Screen and served over https. Run the API with `PUSH_DRY_RUN=1` to log reminders instead of sending them.

## Firebase keys (optional)

Edit `.env` (it is ignored by git) and replace each `VITE_FIREBASE_*` value with your Firebase web app config (Project settings, Your apps). Turn on Email/Password sign-in and create a Firestore database, then restart `npm run dev`. Without them, saved plans and the profile stay in this browser.

## API

| Method and path | What it does |
| --- | --- |
| `GET /api/health` | `{ ok, provider, crawledAt, sources }`. `provider` is `crawled` or `sample`; `sources` reports each feed's last result. |
| `GET /api/events?lat=47.61&lng=-122.33&range=50` | Upcoming events within `range` miles (max 100): crawled events (or samples before the first crawl), plus community events. Returns `{ events, isSample }`. |
| `GET /api/events/:id` | One event, or 404 |
| `POST /api/events` | Adds a community event. Returns it with its new id (201), or 400 with a `fields` list of problems. |
| `GET /api/events/:id/calendar.ics` | The event as a calendar file to import |
| `GET /api/push/key` | The public key browsers need to subscribe to push reminders |
| `PUT /api/push/reminders` | Replaces a browser's reminders. Body: `{ subscription, minutesBefore, events }`; `minutesBefore` is 15, 60, 180 or 1440 |
| `DELETE /api/push/reminders` | Stops a browser's reminders. Body: `{ endpoint }` |
| `POST /api/push/test` | Sends one test notification. Body: `{ subscription }` |

Every event has the same shape: `id, source, title, startsAt, venueName, city, lat, lng, category, price, url, image, performers`. Crawled events also have `sourceName`, `description` and `allDay`. `source` is a crawler source id (`uw`, `spl`), `sample` or `community`.

Try the API from a terminal while `npm run dev` is running:

```
curl "http://localhost:3001/api/events?lat=47.6062&lng=-122.3321&range=25"

curl -X POST http://localhost:3001/api/events \
  -H "Content-Type: application/json" \
  -d '{"title":"Fremont Board Game Night","startsAt":"2026-12-20T19:00","venueName":"Fremont Library","city":"Seattle","lat":47.6511,"lng":-122.3503,"category":"Other","price":0}'
```

Community events are saved in `server/data/community-events.json`.

## Structure

- `src/App.jsx`: providers, navigation bar and routes
- `src/pages/`: Discover, event detail, My Plans, Profile, Sign in
- `src/components/`: NavBar, FilterBar, ViewToggle, EventList, EventCard, EventMap, SaveButton, DayGroup, CalendarView, AddToCalendar, ReminderSettings
- `src/api/events.js`: the web app's only connection to the API
- `src/context/`: sign-in state, and saved plans plus profile
- `server/index.js`: API routes; `server/crawledStore.js`, `server/sampleEvents.js`, `server/communityStore.js`, `server/validate.js`
- `server/push.js`: push keys, reminder store, scheduler and `/api/push` routes; `public/sw.js`: the service worker that shows notifications
- `src/utils/calendarExport.js`: builds .ics files and Google Calendar links (shared by the app and the API)
- `server/crawler/`: `index.js` (the crawl), `sources.js` (feeds), `venues.js` (coordinates), `normalize.js` (feed event to app event), `robots.js`
- `src/utils/`: date, distance and category helpers shared by the web app and the API

## Firestore

`users/{uid}` holds the profile, and `users/{uid}/plans/{eventId}` holds each saved event. Use security rules that let a signed-in user read and write only their own `users/{uid}` documents.

## Known limits

- Anyone who can reach the API can add a community event. A next step is to require a Firebase sign-in token on `POST /api/events`.
- The JSON file store suits local development. A deployed app would store community events in a database such as Firestore and host the API somewhere like Render or Firebase Cloud Functions.
- Map tiles come from OpenStreetMap's public server, which does not allow heavy traffic.
- Venue coordinates in `venues.js` are approximate, which is fine for distance sorting. Feeds rarely include prices, so non-library events show "Price not listed".
- Only add sources that publish a feed or clearly allow crawling. Many ticketing sites forbid scraping in their terms.
