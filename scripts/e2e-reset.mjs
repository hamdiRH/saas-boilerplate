import { rmSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

for (const target of ['local.e2e.db', 'e2e/.auth']) {
  rmSync(path.resolve(root, target), { force: true, recursive: true });
}

console.log('E2E database and persona state cleared. Shared .emails data was retained.');
