import { eq } from 'drizzle-orm';
import { authenticator } from 'otplib';

import { user } from '@/db/schema';
import type { MemoryTransport } from '@/libs/email/memory-transport';
import type { TestAuth } from '@/utils/auth';
import { signIn, signUpAndVerify, TEST_PASSWORD } from '@/utils/auth';

import type { TestDb } from './test-db';

let counter = 0;

export const uniqueTestEmail = (prefix = 'user') => {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}@example.com`;
};

/** A verified user with a live session. `headers` carry its cookies. */
export async function createUserWithSession(
  { db, auth, transport }: { db: TestDb; auth: TestAuth; transport: MemoryTransport },
  email = uniqueTestEmail(),
) {
  await signUpAndVerify(auth, transport, email);
  const [row] = await db.select().from(user).where(eq(user.email, email));
  if (!row) {
    throw new Error('Sign-up should have created the user');
  }
  const { headers } = await signIn(auth, email);
  return { id: row.id, email, headers };
}

export async function enrolTotp(auth: TestAuth, transport: MemoryTransport, email: string) {
  await signUpAndVerify(auth, transport, email);
  const device = await signIn(auth, email);
  const enabled = await auth.api.enableTwoFactor({
    body: { method: 'totp', password: TEST_PASSWORD },
    headers: device.headers,
  });
  if (enabled.method !== 'totp') {
    throw new Error('Expected TOTP setup response');
  }
  const secret = new URL(enabled.totpURI).searchParams.get('secret');
  if (!secret) {
    throw new Error('Expected TOTP setup response to include a secret');
  }
  await auth.api.verifyTOTP({
    body: { code: authenticator.generate(secret) },
    headers: device.headers,
  });
  return { secret, backupCodes: enabled.backupCodes };
}
