import { afterAll, beforeAll, expect, it, vi } from 'vitest';

import { db as mockedDb } from '@/db/client';
import { auth } from '@/libs/auth';
import { setEmailTransport } from '@/libs/email';
import { MemoryTransport } from '@/libs/email/memory-transport';

import { createUserWithSession } from '../utils/auth';
import type { TestDb } from '../utils/test-db';
import { testDb } from './mocks';

vi.mock('next/headers', async () => {
  const mocks = await import('./mocks');
  return mocks.nextHeadersModule();
});
vi.mock('next/navigation', async () => {
  const mocks = await import('./mocks');
  return mocks.nextNavigationModule();
});
vi.mock('next-intl/server', async () => {
  const mocks = await import('./mocks');
  return mocks.nextIntlServerModule();
});
vi.mock('@/i18n/navigation', async () => {
  const mocks = await import('./mocks');
  return mocks.intlNavigationModule();
});
vi.mock('@/db/client', async () => {
  const mocks = await import('./mocks');
  return mocks.testDbModule();
});

const db = mockedDb as unknown as TestDb;
const transport = new MemoryTransport();
let knownEmail = '';

beforeAll(async () => {
  setEmailTransport(transport);
  const user = await createUserWithSession({ db, auth, transport });
  knownEmail = user.email;
}, 60_000);

afterAll(async () => {
  setEmailTransport(undefined);
  await testDb.destroy();
});

const median = (values: number[]) => {
  const sorted = values.toSorted((left, right) => left - right);
  const middle = sorted[Math.floor(values.length / 2)];
  if (middle === undefined) {
    throw new Error('Cannot compute the median of an empty sample.');
  }
  return middle;
};

async function timeSignIn(email: string) {
  const samples: number[] = [];
  for (let index = 0; index < 9; index += 1) {
    const started = performance.now();
    // oxlint-disable-next-line eslint/no-await-in-loop -- Sequential samples avoid timing contention.
    await auth.api
      .signInEmail({ body: { email, password: 'definitely-wrong-123' } })
      .catch(() => null);
    samples.push(performance.now() - started);
  }
  return median(samples);
}

it('sign-in takes about as long for unknown emails as for known ones', async () => {
  const known = await timeSignIn(knownEmail);
  const unknown = await timeSignIn('nobody-at-all@example.com');
  const ratio = known / unknown;

  console.info(
    `median known=${known.toFixed(0)}ms unknown=${unknown.toFixed(0)}ms ratio=${ratio.toFixed(2)}`,
  );
  expect(ratio).toBeGreaterThan(0.4);
  expect(ratio).toBeLessThan(2.5);
}, 120_000);
