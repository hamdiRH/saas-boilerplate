import { describe, expect, it } from 'vitest';

import { isBlockedWhileImpersonating } from './impersonation-guard';

describe('isBlockedWhileImpersonating', () => {
  it('blocks credential, MFA, passkey, and account-removal endpoints', () => {
    for (const path of [
      '/change-password',
      '/change-email',
      '/delete-user',
      '/two-factor/disable',
      '/passkey/delete-passkey',
      '/passkey/generate-register-options',
      '/passkey/verify-registration',
      '/unlink-account',
    ]) {
      expect(isBlockedWhileImpersonating(path)).toBe(true);
    }
  });

  it('also blocks nested blocked endpoints', () => {
    expect(isBlockedWhileImpersonating('/change-password/confirm')).toBe(true);
  });

  it('allows ordinary endpoints and similarly named paths', () => {
    for (const path of [
      '/get-session',
      '/sign-out',
      '/organization/list',
      '/change-password-not',
      '/update-user',
    ]) {
      expect(isBlockedWhileImpersonating(path)).toBe(false);
    }
  });
});
