import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';

import { user } from '@/db/schema';
import { createAuth } from '@/libs/auth';
import { setEmailTransport } from '@/libs/email';
import { MemoryTransport } from '@/libs/email/memory-transport';

import { cookieHeaderFrom, signIn, signUpAndVerify, TEST_PASSWORD } from '../../src/utils/auth';
import { createTestDb } from '../utils/test-db';
import type { TestDb } from '../utils/test-db';

let db: TestDb;
let destroy: () => Promise<void>;
let auth: ReturnType<typeof createAuth>;
const transport = new MemoryTransport();
let counter = 0;
const nextEmail = () => {
  counter += 1;
  return `imp${Date.now()}-${counter}@example.com`;
};
const fresh = { query: { disableCookieCache: true } } as const;

beforeAll(async () => {
  ({ db, destroy } = await createTestDb());
  auth = createAuth(db);
  setEmailTransport(transport);
}, 30_000);
afterAll(async () => {
  setEmailTransport(undefined);
  await destroy();
});
beforeEach(() => transport.clear());

it('marks impersonation sessions, blocks password changes, and restores the admin session', async () => {
  const adminEmail = nextEmail();
  const targetEmail = nextEmail();
  await signUpAndVerify(auth, transport, adminEmail);
  await signUpAndVerify(auth, transport, targetEmail);
  await db.update(user).set({ role: 'admin' }).where(eq(user.email, adminEmail));

  const [admin] = await db.select().from(user).where(eq(user.email, adminEmail));
  const [target] = await db.select().from(user).where(eq(user.email, targetEmail));
  if (!admin || !target) {
    throw new Error('Sign-up should have created both users');
  }
  const adminDevice = await signIn(auth, adminEmail);

  const started = await auth.api.impersonateUser({
    body: { userId: target.id },
    headers: adminDevice.headers,
    asResponse: true,
  });
  expect(started.status).toBe(200);
  expect(started.headers.getSetCookie()).not.toHaveLength(0);
  const impersonatedHeaders = cookieHeaderFrom(started);
  const impersonated = await auth.api.getSession({ headers: impersonatedHeaders, ...fresh });
  expect(impersonated).toBeTruthy();
  expect(impersonated?.user.id).toBe(target.id);
  expect(impersonated?.session.impersonatedBy).toBeTruthy();

  await expect(
    auth.api.changePassword({
      body: { currentPassword: TEST_PASSWORD, newPassword: 'Another-Passw0rd-123!' },
      headers: impersonatedHeaders,
    }),
  ).rejects.toMatchObject({ body: { code: 'BLOCKED_WHILE_IMPERSONATING' } });

  const stopped = await auth.api.stopImpersonating({
    headers: impersonatedHeaders,
    asResponse: true,
  });
  const restored = await auth.api.getSession({
    headers: cookieHeaderFrom(stopped),
    ...fresh,
  });
  expect(restored?.user.id).toBe(admin.id);
  expect(restored?.session.impersonatedBy).toBeFalsy();
});

it('does not allow a regular user to impersonate another account', async () => {
  const userEmail = nextEmail();
  const targetEmail = nextEmail();
  await signUpAndVerify(auth, transport, userEmail);
  await signUpAndVerify(auth, transport, targetEmail);

  const [target] = await db.select().from(user).where(eq(user.email, targetEmail));
  if (!target) {
    throw new Error('Sign-up should have created the target user');
  }
  const device = await signIn(auth, userEmail);

  await expect(
    auth.api.impersonateUser({ body: { userId: target.id }, headers: device.headers }),
  ).rejects.toThrow();
});
