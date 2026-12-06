import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, it } from 'vitest';

const script = fileURLToPath(new URL('../../scripts/setup-env.mjs', import.meta.url));

function runSetupEnv(contents: string) {
  const directory = mkdtempSync(path.join(tmpdir(), 'saas-env-'));
  try {
    writeFileSync(path.join(directory, '.env.local'), contents);
    const result = spawnSync(process.execPath, [script], { cwd: directory, encoding: 'utf-8' });
    expect(result.status, result.stderr).toBe(0);
    return readFileSync(path.join(directory, '.env.local'), 'utf-8');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

it('replaces an empty template secret instead of adding a duplicate key', () => {
  const updated = runSetupEnv('NEXT_PUBLIC_APP_URL=http://localhost:3000\nBETTER_AUTH_SECRET=\n');
  const matches = updated.match(/^BETTER_AUTH_SECRET=.+$/gmu) ?? [];

  expect(matches).toHaveLength(1);
  expect(matches[0]).toMatch(/^BETTER_AUTH_SECRET=.{32,}$/u);
});

it('preserves an existing non-empty secret', () => {
  const contents = 'BETTER_AUTH_SECRET=keep-this-secret\n';

  expect(runSetupEnv(contents)).toBe(contents);
});
