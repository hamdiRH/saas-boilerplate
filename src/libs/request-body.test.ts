import { describe, expect, it } from 'vitest';

import { readEmail } from './request-body';

const post = (body: unknown, headers?: Record<string, string>) =>
  new Request('http://localhost/api/auth/sign-up/email', {
    method: 'POST',
    headers: headers ?? { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

describe('readEmail', () => {
  it('normalizes the email and leaves the original request body readable', async () => {
    const request = post({ email: ' Ada@Example.COM ', password: 'x' });

    await expect(readEmail(request)).resolves.toBe('ada@example.com');
    await expect(request.json()).resolves.toMatchObject({ password: 'x' });
  });

  it('ignores GET, non-JSON, malformed JSON, and invalid email fields', async () => {
    await expect(readEmail(new Request('http://localhost/', { method: 'GET' }))).resolves.toBe(
      undefined,
    );
    await expect(
      readEmail(post('email=ada@example.com', { 'content-type': 'text/plain' })),
    ).resolves.toBe(undefined);
    await expect(readEmail(post('{nope'))).resolves.toBe(undefined);
    await expect(readEmail(post({ email: 42 }))).resolves.toBe(undefined);
    await expect(readEmail(post({ email: '   ' }))).resolves.toBe(undefined);
    await expect(readEmail(post({ email: 'a'.repeat(255) }))).resolves.toBe(undefined);
  });

  it('ignores oversized bodies even when Content-Length is absent', async () => {
    const request = post({ email: 'ada@example.com', padding: 'x'.repeat(10_000) });

    expect(request.headers.has('content-length')).toBe(false);
    await expect(readEmail(request)).resolves.toBe(undefined);
    expect(request.bodyUsed).toBe(false);
  });

  it('skips bodies whose declared length exceeds the parsing limit', async () => {
    const request = post(
      { email: 'ada@example.com' },
      { 'content-length': '10001', 'content-type': 'application/json' },
    );

    await expect(readEmail(request)).resolves.toBe(undefined);
    expect(request.bodyUsed).toBe(false);
  });
});
