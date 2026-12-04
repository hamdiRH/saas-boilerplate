import { describe, expect, it } from 'vitest';

import { denyResponse } from './proxy-responses';

describe('denyResponse', () => {
  it('returns a structured API error with request correlation and retry guidance', async () => {
    const response = denyResponse(
      { allowed: false, reason: 'rate_limit', status: 429 },
      'trace-12345678',
      true,
    );

    expect(response.status).toBe(429);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.get('x-request-id')).toBe('trace-12345678');
    expect(response.headers.get('retry-after')).toBe('60');
    await expect(response.json()).resolves.toEqual({
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please slow down.',
    });
  });

  it('returns plain text for page denials without a retry header', async () => {
    const response = denyResponse(
      { allowed: false, reason: 'bot', status: 403 },
      'trace-12345678',
      false,
    );

    expect(response.status).toBe(403);
    expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(response.headers.get('x-request-id')).toBe('trace-12345678');
    expect(response.headers.get('retry-after')).toBeNull();
    await expect(response.text()).resolves.toBe('Automated traffic is not allowed.');
  });
});
