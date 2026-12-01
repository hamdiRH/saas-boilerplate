import { authenticator } from 'otplib';

import type { MemoryTransport } from '@/libs/email/memory-transport';
import type { TestAuth } from '@/utils/auth';
import { signIn, signUpAndVerify, TEST_PASSWORD } from '@/utils/auth';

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
