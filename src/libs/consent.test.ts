import { describe, expect, it } from 'vitest';

import {
  CONSENT_VERSION,
  consentCookieString,
  DENIED,
  parseConsent,
  readConsentFromCookieHeader,
  resolveInitial,
  serializeConsent,
} from './consent';

describe('parseConsent', () => {
  it('round-trips a choice', () => {
    expect(parseConsent(serializeConsent({ analytics: true, replay: false }))).toEqual({
      analytics: true,
      replay: false,
    });
  });

  it('treats missing, corrupt and outdated cookies as no decision', () => {
    expect(parseConsent(undefined)).toBeNull();
    expect(parseConsent('%7Bnot json')).toBeNull();
    expect(
      parseConsent(
        encodeURIComponent(
          JSON.stringify({ v: CONSENT_VERSION + 1, analytics: true, replay: true }),
        ),
      ),
    ).toBeNull();
    expect(
      parseConsent(
        encodeURIComponent(JSON.stringify({ v: CONSENT_VERSION, analytics: 'yes', replay: true })),
      ),
    ).toBeNull();
  });
});

describe('resolveInitial', () => {
  it('defaults to denied and asks', () => {
    expect(resolveInitial({ cookie: undefined, gpc: false })).toEqual({
      status: 'unset',
      choice: DENIED,
    });
  });

  it('respects a stored choice', () => {
    const cookie = serializeConsent({ analytics: true, replay: true });
    expect(resolveInitial({ cookie, gpc: false })).toEqual({
      status: 'set',
      choice: { analytics: true, replay: true },
    });
  });

  it('uses denied without prompting for Global Privacy Control', () => {
    expect(resolveInitial({ cookie: undefined, gpc: true })).toEqual({
      status: 'set',
      choice: DENIED,
    });
    const cookie = serializeConsent({ analytics: true, replay: true });
    expect(resolveInitial({ cookie, gpc: true }).choice.analytics).toBe(false);
  });
});

it('builds a first-party, lax, long-lived cookie', () => {
  const secure = consentCookieString(DENIED, { secure: true }, 1);
  expect(secure).toMatch(/^consent=.+; Path=\/; Max-Age=15552000; SameSite=Lax; Secure$/u);
  expect(consentCookieString(DENIED, { secure: false }, 1)).not.toContain('Secure');
});

it('reads the consent cookie out of a Cookie header', () => {
  expect(readConsentFromCookieHeader('a=1; consent=abc; b=2')).toBe('abc');
  expect(readConsentFromCookieHeader('a=1')).toBeUndefined();
});
