// Seattle Scout crawler: reads the iCal feeds in sources.js and saves upcoming events
// to server/data/crawled-events.json, which the API serves.
//
//   npm run crawl                         crawl every enabled source
//   npm run crawl -- --only uw            crawl one source
//   npm run crawl -- --file uw=feed.ics   read a saved .ics file instead of downloading (for testing)
import { readFile, rename, writeFile } from 'node:fs/promises';
import ical from 'node-ical';
import { SOURCES } from './sources.js';
import { normalizeEvent } from './normalize.js';
import { isAllowedByRobots } from './robots.js';

const OUTPUT = new URL('../data/crawled-events.json', import.meta.url);
const USER_AGENT = 'SeattleScoutCrawler/0.1 (student class project; reads public event feeds once a day)';
const DAYS_AHEAD = 60;
const PAUSE_BETWEEN_SOURCES_MS = 2000;
const REQUEST_TIMEOUT_MS = 20000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseArgs(argv) {
  const options = { only: null, files: {} };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--only') options.only = argv[++i];
    if (argv[i] === '--file') {
      const [id, path] = argv[++i].split('=');
      options.files[id] = path;
    }
  }
  return options;
}

async function download(source) {
  if (!(await isAllowedByRobots(source.url, USER_AGENT))) {
    throw new Error('robots.txt does not allow crawling this feed');
  }
  let response;
  try {
    response = await fetch(source.url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/calendar' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const reason = error.cause?.code ?? error.cause?.message ?? error.message;
    throw new Error(`could not download the feed (${reason}). Check your internet connection and the URL.`);
  }
  if (!response.ok) throw new Error(`feed returned HTTP ${response.status}`);
  const text = await response.text();
  if (!text.includes('BEGIN:VCALENDAR')) throw new Error('response is not an iCal feed (check the URL)');
  return text;
}

// Every occurrence of one VEVENT inside the window. node-ical expands repeating events and handles
// cancelled dates (EXDATE), moved occurrences (RECURRENCE-ID) and daylight-saving changes.
function occurrences(item, windowStart, windowEnd) {
  return ical
    .expandRecurringEvent(item, { from: windowStart, to: windowEnd })
    .map((instance) => ({ event: instance.event, start: instance.start, allDay: instance.isFullDay }));
}

async function crawlSource(source, text, windowStart, windowEnd) {
  const parsed = ical.sync.parseICS(text);
  const events = new Map();
  const skipped = {};
  const unmatched = {};

  for (const item of Object.values(parsed)) {
    if (item.type !== 'VEVENT' || item.status === 'CANCELLED') continue;
    for (const { event, start, allDay } of occurrences(item, windowStart, windowEnd)) {
      if (event.status === 'CANCELLED') continue;
      const result = normalizeEvent(event, start, allDay, source);
      if (result.event) {
        events.set(result.event.id, result.event);
      } else {
        skipped[result.skip] = (skipped[result.skip] ?? 0) + 1;
        if (result.location) unmatched[result.location] = (unmatched[result.location] ?? 0) + 1;
      }
    }
  }
  return { events: [...events.values()], skipped, unmatched };
}

async function readPrevious() {
  try {
    return JSON.parse(await readFile(OUTPUT, 'utf8'));
  } catch {
    return { events: [], sources: [] };
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const windowStart = new Date();
  const windowEnd = new Date(windowStart.getTime() + DAYS_AHEAD * 86400000);
  const previous = await readPrevious();
  const sources = SOURCES.filter((source) => source.enabled && (!options.only || source.id === options.only));
  if (sources.length === 0) throw new Error(`No enabled source matches "${options.only}".`);

  const results = [];
  for (const [index, source] of sources.entries()) {
    if (index > 0 && !options.files[source.id]) await sleep(PAUSE_BETWEEN_SOURCES_MS);
    const report = { id: source.id, name: source.name, crawledAt: new Date().toISOString() };
    try {
      let text;
      if (options.files[source.id]) {
        text = await readFile(options.files[source.id], 'utf8');
        report.from = options.files[source.id];
      } else if (!/^https?:\/\//.test(source.url)) {
        throw new Error('no feed URL yet: set it in server/crawler/sources.js');
      } else {
        text = await download(source);
        report.from = source.url;
      }
      const { events, skipped, unmatched } = await crawlSource(source, text, windowStart, windowEnd);
      Object.assign(report, { ok: true, count: events.length, skipped, events });
      console.log(`✓ ${source.name}: ${events.length} upcoming events`);
      if (Object.keys(skipped).length) console.log(`  skipped: ${JSON.stringify(skipped)}`);
      const topUnmatched = Object.entries(unmatched).sort((a, b) => b[1] - a[1]).slice(0, 8);
      if (topUnmatched.length) {
        console.log('  locations with no coordinates (add them to venues.js):');
        topUnmatched.forEach(([location, n]) => console.log(`    ${n} × ${location}`));
      }
    } catch (error) {
      // Keep this source's events from the last good crawl, so one broken feed doesn't empty the app.
      const kept = previous.events.filter((event) => event.source === source.id);
      Object.assign(report, { ok: false, error: error.message, count: kept.length, events: kept });
      console.log(`✗ ${source.name}: ${error.message}${kept.length ? ` (kept ${kept.length} events from last time)` : ''}`);
    }
    results.push(report);
  }

  // Sources not crawled this run keep their previous events.
  const crawledIds = new Set(results.map((report) => report.id));
  const untouched = previous.events.filter((event) => !crawledIds.has(event.source));
  const now = new Date().toISOString().slice(0, 19);
  const events = [...untouched, ...results.flatMap((report) => report.events)]
    .filter((event) => event.startsAt >= now.slice(0, 10))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const output = {
    crawledAt: new Date().toISOString(),
    sources: [
      ...previous.sources.filter((report) => !crawledIds.has(report.id)),
      ...results.map(({ events: _events, ...report }) => report),
    ],
    events,
  };
  const temp = new URL('../data/crawled-events.tmp.json', import.meta.url);
  await writeFile(temp, `${JSON.stringify(output, null, 2)}\n`);
  await rename(temp, OUTPUT);
  console.log(`Saved ${events.length} events to server/data/crawled-events.json`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
