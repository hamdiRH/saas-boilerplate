import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

import { ACTION_REGISTRY } from './action-registry';

const ACTIONS_DIR = path.join('src', 'actions');

function exportedActions(): string[] {
  return readdirSync(ACTIONS_DIR)
    .filter((file) => file.endsWith('.ts'))
    .flatMap((file) =>
      [
        ...readFileSync(path.join(ACTIONS_DIR, file), 'utf-8').matchAll(
          /export async function \w+\(/gu,
        ),
      ].map((match) => match[0].slice('export async function '.length, -1)),
    );
}

it('every Server Action is classified in the registry', () => {
  const missing = exportedActions().filter((name) => !(name in ACTION_REGISTRY));
  expect(
    missing,
    `New action(s) without a security classification: ${missing.join(', ')}\nAdd them to tests/security/action-registry.ts`,
  ).toEqual([]);
});

it('the registry has no rows for actions that no longer exist', () => {
  const exported = exportedActions();
  const stale = Object.keys(ACTION_REGISTRY).filter((name) => !exported.includes(name));
  expect(stale, `Stale registry rows: ${stale.join(', ')}`).toEqual([]);
});

it('exempt rows explain where the action is covered', () => {
  for (const [name, coverage] of Object.entries(ACTION_REGISTRY)) {
    if (coverage.kind === 'exempt') {
      expect(coverage.reason.length, name).toBeGreaterThan(20);
    }
  }
});
