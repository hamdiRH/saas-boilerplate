import { describe, expect, it } from 'vitest';

import { buildCsp, connectSourcesFor, usesStrictCsp } from './csp';

const base = { dev: false, reportUri: '/api/csp-report' };

describe('buildCsp', () => {
  it('keeps strict dynamic areas usable with same-origin and inline framework scripts', () => {
    const policy = buildCsp({ ...base, strict: true });
    expect(policy).toContain(`script-src 'self' 'unsafe-inline'`);
  });

  it('uses unsafe-inline scripts only for relaxed static pages', () => {
    const [script = ''] = buildCsp({ ...base, strict: false }).match(/script-src[^;]*/u) ?? [];
    expect(script).toContain(`'unsafe-inline'`);
    expect(script).not.toContain('nonce-');
  });

  it('blocks framing, plugins and base-tag tricks', () => {
    for (const strict of [true, false]) {
      const policy = buildCsp({ ...base, strict });
      expect(policy).toContain(`frame-ancestors 'none'`);
      expect(policy).toContain(`object-src 'none'`);
      expect(policy).toContain(`base-uri 'self'`);
      expect(policy).toContain(`form-action 'self'`);
    }
  });

  it('allows eval only in development', () => {
    expect(buildCsp({ ...base, strict: true, dev: true })).toContain(`'unsafe-eval'`);
    expect(buildCsp({ ...base, strict: true, dev: false })).not.toContain('unsafe-eval');
  });

  it('adds connect sources, reporting and optional HTTPS upgrades', () => {
    const policy = buildCsp({
      ...base,
      strict: true,
      connectSources: ['https://o1.ingest.sentry.io'],
      upgradeInsecure: true,
    });
    expect(policy).toContain(`connect-src 'self' https://o1.ingest.sentry.io`);
    expect(policy).toContain('report-uri /api/csp-report');
    expect(policy).toContain('upgrade-insecure-requests');
  });
});

describe('usesStrictCsp', () => {
  it('is strict for dynamic areas and relaxed for static pages', () => {
    for (const path of [
      '/dashboard/acme',
      '/fr/admin/users',
      '/sign-in',
      '/fr/two-factor',
      '/accept-invitation/x',
    ]) {
      expect(usesStrictCsp(path), path).toBe(true);
    }
    for (const path of ['/', '/fr', '/contact', '/fr/contact', '/does-not-exist']) {
      expect(usesStrictCsp(path), path).toBe(false);
    }
  });
});

describe('connectSourcesFor', () => {
  it('derives origins only from configured integrations', () => {
    expect(
      connectSourcesFor({
        sentryDsn: 'https://pub@o9.ingest.de.sentry.io/123',
        spotlight: false,
        dev: false,
      }),
    ).toEqual(['https://o9.ingest.de.sentry.io']);
    expect(connectSourcesFor({ spotlight: true, dev: true })).toEqual(['http://localhost:8969']);
    expect(connectSourcesFor({ spotlight: true, dev: false })).toEqual([]);
    expect(connectSourcesFor({ sentryDsn: 'not a url', spotlight: false, dev: false })).toEqual([]);
  });
});
