import { expect, test } from './fixtures';

for (const path of ['/', '/sign-in', '/fr/contact', '/api/health']) {
  test(`${path} carries the security headers`, async ({ request }) => {
    const response = await request.get(path);
    const headers = response.headers();

    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['cross-origin-opener-policy']).toBe('same-origin');
    expect(headers['permissions-policy']).toContain('publickey-credentials-get=(self)');
    expect(headers['strict-transport-security']).toContain('max-age=63072000');
    expect(headers['x-powered-by']).toBeUndefined();
  });
}
