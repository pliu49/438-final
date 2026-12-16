import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dataFile } from './dataDir.js';

// On a host, the API runs the crawler itself: when it starts (if the saved events are missing or
// older than the interval) and then every CRAWL_EVERY_HOURS hours. Off unless that variable is set,
// so restarts during development don't re-download the feeds each time.
const CRAWLER = fileURLToPath(new URL('./crawler/index.js', import.meta.url));

function runCrawler() {
  return new Promise((resolve) => {
    // A separate process, so a crawl problem can never take the API down.
    execFile(process.execPath, [CRAWLER], { timeout: 5 * 60 * 1000 }, (error, stdout, stderr) => {
      process.stdout.write(stdout);
      if (error) console.error(`Crawl failed: ${stderr || error.message}`);
      resolve();
    });
  });
}

// Hours since the last crawl that saved events. A crawl that saved none (every feed failed)
// doesn't count, so the next start tries again instead of waiting a whole interval.
async function hoursSinceLastCrawl() {
  try {
    const saved = JSON.parse(await readFile(dataFile('crawled-events.json'), 'utf8'));
    if (!saved.events?.length || !saved.crawledAt) return Infinity;
    return (Date.now() - Date.parse(saved.crawledAt)) / 3600000;
  } catch {
    return Infinity; // never crawled on this machine
  }
}

export function scheduleCrawls() {
  const everyHours = Number(process.env.CRAWL_EVERY_HOURS);
  if (!Number.isFinite(everyHours) || everyHours <= 0) return;

  hoursSinceLastCrawl().then((hours) => {
    if (hours >= everyHours) runCrawler();
  });
  setInterval(runCrawler, everyHours * 3600000);
  console.log(`Crawling the event feeds every ${everyHours} hours.`);
}
