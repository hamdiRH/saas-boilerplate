import { afterAll, beforeAll, expect, it } from 'vitest';

import { session, user } from '@/db/schema';

import { userFactory } from '../../tests/factories/user.factory';
import type { TestDb } from '../../tests/utils/test-db';
import { createTestDb } from '../../tests/utils/test-db';
import { findUserById, listSessionsForUser, searchUsers } from './admin-queries';

let db: TestDb;
let destroy: () => Promise<void>;

beforeAll(async () => {
  ({ db, destroy } = await createTestDb());
  await db
    .insert(user)
    .values([
      userFactory.build({ name: 'Alice Wonder', email: 'alice@example.com' }),
      userFactory.build({ name: 'Bob 100%', email: 'bob@example.com' }),
    ]);
}, 30_000);
afterAll(() => destroy());

it('searches by email or name and escapes LIKE wildcards', async () => {
  const byEmail = await searchUsers(db, { search: 'alice' });
  const byName = await searchUsers(db, { search: 'wonder' });
  const literalPercent = await searchUsers(db, { search: '%' });
  const literalUnderscore = await searchUsers(db, { search: '100_' });
  const escapedPercent = await searchUsers(db, { search: '100%' });
  expect(byEmail.items.map((item) => item.email)).toEqual(['alice@example.com']);
  expect(byName.total).toBe(1);
  expect(literalPercent.total).toBe(1);
  expect(literalUnderscore.total).toBe(0);
  expect(escapedPercent.total).toBe(1);
});

it('filters by role and ban status, combined with search', async () => {
  await db.insert(user).values([
    userFactory.build({ name: 'Filter Admin', email: 'filter-admin@example.com', role: 'admin' }),
    userFactory.build({
      name: 'Filter Banned',
      email: 'filter-banned@example.com',
      banned: true,
    }),
  ]);
  const admins = await searchUsers(db, { role: 'admin', search: 'filter' });
  const banned = await searchUsers(db, { banned: true, search: 'filter' });
  const active = await searchUsers(db, { banned: false, search: 'filter' });
  const plainUsers = await searchUsers(db, { role: 'user', search: 'filter' });
  expect(admins.items.map((item) => item.email)).toEqual(['filter-admin@example.com']);
  expect(banned.items.map((item) => item.email)).toEqual(['filter-banned@example.com']);
  expect(active.items.map((item) => item.email)).toEqual(['filter-admin@example.com']);
  expect(plainUsers.items.map((item) => item.email)).toEqual(['filter-banned@example.com']);
});

it('finds a user by id and returns undefined otherwise', async () => {
  const search = await searchUsers(db, { search: 'bob' });
  const [bob] = search.items;
  expect(bob).toBeDefined();
  if (!bob) {
    throw new Error('Expected the search to find Bob');
  }
  const foundBob = await findUserById(db, bob.id);
  const missingUser = await findUserById(db, 'nope');
  expect(foundBob?.email).toBe('bob@example.com');
  expect(missingUser).toBeUndefined();
});

it('lists sessions without returning session tokens', async () => {
  const search = await searchUsers(db, { search: 'alice' });
  const [alice] = search.items;
  if (!alice) {
    throw new Error('Expected the search to find Alice');
  }
  await db.insert(session).values({
    expiresAt: new Date(Date.now() + 60_000),
    id: 'alice-session',
    token: 'secret-session-token',
    userId: alice.id,
  });

  const sessions = await listSessionsForUser(db, alice.id);
  expect(sessions).toHaveLength(1);
  const [aliceSession] = sessions;
  expect(aliceSession).not.toHaveProperty('token');
});
