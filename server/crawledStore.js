import { readFile } from 'node:fs/promises';

// Events saved by the crawler (npm run crawl). Read on every request, so a new crawl shows up
// without restarting the API.
const FILE = new URL('./data/crawled-events.json', import.meta.url);

export async function readCrawled() {
  try {
    const data = JSON.parse(await readFile(FILE, 'utf8'));
    return { crawledAt: data.crawledAt ?? null, sources: data.sources ?? [], events: data.events ?? [] };
  } catch (error) {
    if (error.code === 'ENOENT') return { crawledAt: null, sources: [], events: [] };
    throw error;
  }
}
