import { describe, expect, it } from 'vitest';

import { buildSecurityHeaders } from './security-headers';

const asMap = (production: boolean) =>
  new Map(buildSecurityHeaders({ production }).map((header) => [header.key, header.value]));

describe('buildSecurityHeaders', () => {
  it('always sends the baseline protections, once each', () => {
    const entries = buildSecurityHeaders({ production: false });
    expect(new Set(entries.map((entry) => entry.key)).size).toBe(entries.length);

    const headers = asMap(false);
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headers.get('X-Frame-Options')).toBe('DENY');
    expect(headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin');
  });

  it('keeps passkeys working while denying powerful features', () => {
    const policy = asMap(false).get('Permissions-Policy');
    expect(policy).toContain('publickey-credentials-get=(self)');
    expect(policy).toContain('publickey-credentials-create=(self)');
    for (const denied of ['camera=()', 'microphone=()', 'geolocation=()']) {
      expect(policy).toContain(denied);
    }
  });

  it('adds HSTS only in production', () => {
    expect(asMap(false).has('Strict-Transport-Security')).toBe(false);
    expect(asMap(true).get('Strict-Transport-Security')).toContain('max-age=63072000');
    expect(asMap(true).get('Strict-Transport-Security')).toContain('preload');
  });
});
