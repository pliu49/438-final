import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// Where the API and crawler keep their JSON files. Defaults to server/data. On a host with a
// persistent disk, set DATA_DIR to the disk's mount path (for example /var/data) so files
// survive restarts and redeploys.
export const DATA_DIR = process.env.DATA_DIR || fileURLToPath(new URL('./data', import.meta.url));
mkdirSync(DATA_DIR, { recursive: true });

export const dataFile = (name) => join(DATA_DIR, name);
