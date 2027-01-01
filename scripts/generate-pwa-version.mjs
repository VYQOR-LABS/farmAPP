import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
await writeFile(
  path.join(root, 'public/sw-version.json'),
  `${JSON.stringify({ version: randomUUID() })}\n`,
);
