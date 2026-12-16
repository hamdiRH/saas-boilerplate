import { expect, it } from 'vitest';

import { authErrorKey } from './auth-error-keys';

it('maps known codes, rate limits and unknown errors', () => {
  expect(authErrorKey({ code: 'INVALID_EMAIL_OR_PASSWORD', status: 401 })).toBe(
    'auth.errors.invalidCredentials',
  );
  expect(authErrorKey({ code: 'EMAIL_NOT_VERIFIED', status: 403 })).toBe(
    'auth.errors.emailNotVerified',
  );
  expect(authErrorKey({ code: 'EMAIL_REJECTED', status: 400 })).toBe('validation.emailRejected');
  expect(authErrorKey({ code: 'SOLE_OWNER', status: 400 })).toBe('org.errors.soleOwner');
  expect(authErrorKey({ status: 429 })).toBe('errors.rateLimited');
  expect(authErrorKey({ code: 'SOMETHING_NEW', status: 500 })).toBe('errors.internal');
  expect(authErrorKey(null)).toBe('errors.internal');
});

it('uses the per-feature fallback and maps cancelled passkey prompts', () => {
  expect(authErrorKey({ code: 'UNKNOWN' }, 'auth.errors.passkeyFailed')).toBe(
    'auth.errors.passkeyFailed',
  );
  expect(authErrorKey({ code: 'AUTH_CANCELLED' }, 'auth.errors.passkeyFailed')).toBe(
    'auth.errors.passkeyCancelled',
  );
});

it('maps organization errors and falls back for unmapped forbidden errors', () => {
  expect(authErrorKey({ code: 'ORGANIZATION_SLUG_ALREADY_TAKEN', status: 400 })).toBe(
    'org.create.slugTaken',
  );
  expect(authErrorKey({ code: 'USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION', status: 400 })).toBe(
    'org.errors.alreadyMember',
  );
  expect(authErrorKey({ code: 'USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION', status: 400 })).toBe(
    'org.errors.alreadyInvited',
  );
  expect(authErrorKey({ code: 'INVITATION_EMAIL_FAILED', status: 502 })).toBe(
    'org.errors.inviteEmailFailed',
  );
  expect(authErrorKey({ code: 'INVITATION_NOT_FOUND', status: 404 })).toBe('org.accept.invalid');
  expect(
    authErrorKey({
      code: 'EMAIL_VERIFICATION_REQUIRED_BEFORE_ACCEPTING_OR_REJECTING_INVITATION',
      status: 403,
    }),
  ).toBe('auth.errors.emailNotVerified');
  expect(authErrorKey({ status: 403 })).toBe('errors.forbidden');
  expect(authErrorKey({ code: 'EMAIL_NOT_VERIFIED', status: 403 })).toBe(
    'auth.errors.emailNotVerified',
  );
});
