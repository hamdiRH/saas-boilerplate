import { eq } from 'drizzle-orm';
import { authenticator } from 'otplib';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { twoFactor, user } from '@/db/schema';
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
  return `mfa${Date.now()}-${counter}@example.com`;
};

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

const userRow = async (email: string) => {
  const rows = await db.select().from(user).where(eq(user.email, email));
  return rows[0];
};

const fresh = { query: { disableCookieCache: true } } as const;

async function enrol(email: string) {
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
  return { backupCodes: enabled.backupCodes, secret };
}

async function passwordSignIn(email: string) {
  const response = await auth.api.signInEmail({
    body: { email, password: TEST_PASSWORD },
    asResponse: true,
  });
  return { pending: cookieHeaderFrom(response), response };
}

describe('TOTP enrolment', () => {
  it('only becomes active after a valid code, and never stores the secret in clear text', async () => {
    const email = nextEmail();
    await signUpAndVerify(auth, transport, email);
    const device = await signIn(auth, email);

    // 🔍 method names: enableTwoFactor / verifyTOTP
    const enabled = await auth.api.enableTwoFactor({
      body: { method: 'totp', password: TEST_PASSWORD },
      headers: device.headers,
    });
    expect(enabled.method).toBe('totp');
    if (enabled.method !== 'totp') {
      throw new Error('Expected TOTP setup response');
    }
    const secret = new URL(enabled.totpURI).searchParams.get('secret');
    if (!secret) {
      throw new Error('Expected TOTP setup response to include a secret');
    }

    expect(enabled.backupCodes).toHaveLength(10);
    const beforeVerification = await userRow(email);
    // Not active until the first valid TOTP code.
    expect(beforeVerification?.twoFactorEnabled).toBeFalsy();

    await expect(
      auth.api.verifyTOTP({ body: { code: '000000' }, headers: device.headers }),
    ).rejects.toThrow();
    const afterInvalidCode = await userRow(email);
    expect(afterInvalidCode?.twoFactorEnabled).toBeFalsy();

    await auth.api.verifyTOTP({
      body: { code: authenticator.generate(secret) },
      headers: device.headers,
    });
    const row = await userRow(email);
    expect(row?.twoFactorEnabled).toBe(true);
    if (!row) {
      throw new Error('Expected user to exist after TOTP verification');
    }

    const [stored] = await db.select().from(twoFactor).where(eq(twoFactor.userId, row.id));
    // encrypted at rest
    expect(stored?.secret).not.toBe(secret);
    const [firstBackupCode] = enabled.backupCodes;
    if (!firstBackupCode) {
      throw new Error('Expected a backup code');
    }
    expect(stored?.backupCodes).not.toContain(firstBackupCode);
  });

  it('requires the correct password to start enrolment', async () => {
    const email = nextEmail();
    await signUpAndVerify(auth, transport, email);
    const device = await signIn(auth, email);

    await expect(
      auth.api.enableTwoFactor({
        body: { method: 'totp', password: 'Wrong-Passw0rd-123' },
        headers: device.headers,
      }),
    ).rejects.toThrow();
  });
});

describe('second factor at sign-in', () => {
  it('does not create a session after a correct password alone', async () => {
    const email = nextEmail();
    await enrol(email);

    const { pending, response } = await passwordSignIn(email);
    expect(await response.json()).toMatchObject({ twoFactorRedirect: true });
    expect(await auth.api.getSession({ headers: pending, ...fresh })).toBeNull();
  });

  it('requires a valid TOTP code to complete sign-in', async () => {
    const email = nextEmail();
    const { secret } = await enrol(email);

    const { pending } = await passwordSignIn(email);
    const currentCode = authenticator.generate(secret);
    const wrongCode = `${currentCode.slice(0, -1)}${(Number(currentCode.at(-1)) + 1) % 10}`;
    await expect(
      auth.api.verifyTOTP({ body: { code: wrongCode }, headers: pending }),
    ).rejects.toThrow();
    expect(await auth.api.getSession({ headers: pending, ...fresh })).toBeNull();

    const verified = await auth.api.verifyTOTP({
      body: { code: authenticator.generate(secret) },
      headers: pending,
      asResponse: true,
    });
    expect(
      await auth.api.getSession({ headers: cookieHeaderFrom(verified), ...fresh }),
    ).not.toBeNull();
  });

  it('accepts a backup code once only', async () => {
    const email = nextEmail();
    const { backupCodes } = await enrol(email);
    const [code] = backupCodes;
    if (!code) {
      throw new Error('Expected a backup code');
    }

    const first = await passwordSignIn(email);
    const accepted = await auth.api.verifyBackupCode({
      body: { code },
      headers: first.pending,
      asResponse: true,
    });
    expect(
      await auth.api.getSession({ headers: cookieHeaderFrom(accepted), ...fresh }),
    ).not.toBeNull();

    const second = await passwordSignIn(email);
    await expect(
      auth.api.verifyBackupCode({ body: { code }, headers: second.pending }),
    ).rejects.toThrow();
    expect(await auth.api.getSession({ headers: second.pending, ...fresh })).toBeNull();
  });
});
