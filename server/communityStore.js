import { readFile, writeFile } from 'node:fs/promises';

// Community events are kept in a JSON file next to the server. Fine for a class project;
// a deployed app would keep them in a database such as Firestore.
const FILE = new URL('./data/community-events.json', import.meta.url);

async function readAll() {
  try {
    return JSON.parse(await readFile(FILE, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

export const listCommunityEvents = () => readAll();

export async function getCommunityEvent(id) {
  return (await readAll()).find((event) => event.id === id) ?? null;
}

export async function addCommunityEvent(fields) {
  const events = await readAll();
  const event = {
    id: `community-${Date.now()}`,
    source: 'community',
    image: null,
    performers: [],
    ...fields,
  };
  events.push(event);
  await writeFile(FILE, `${JSON.stringify(events, null, 2)}\n`);
  return event;
}
