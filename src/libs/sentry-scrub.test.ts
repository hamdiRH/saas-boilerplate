import { describe, expect, it } from 'vitest';

import { scrubEvent, scrubString } from './sentry-scrub';

describe('scrubString', () => {
  it('redacts secret and identifying URL parameters while preserving safe values', () => {
    expect(scrubString('https://app.test/reset?token=abc123&lang=fr')).toBe(
      'https://app.test/reset?token=[REDACTED]&lang=fr',
    );
    expect(scrubString('failed for /verify?code=999111')).toBe(
      'failed for /verify?code=[REDACTED]',
    );
    expect(scrubString('Bad token=SECRET')).toBe('Bad token=[REDACTED]');
    expect(scrubString('/profile?email=ada%40example.com&user=ada')).toBe(
      '/profile?email=[REDACTED]&user=[REDACTED]',
    );
    expect(scrubString('/api?client_secret=SECRET&api_key=KEY')).toBe(
      '/api?client_secret=[REDACTED]&api_key=[REDACTED]',
    );
  });

  it('removes email addresses and IPv4 or IPv6 addresses from free text', () => {
    expect(scrubString('Contact ada@example.com from 192.0.2.10 or 2001:db8::1')).toBe(
      'Contact [REDACTED] from [REDACTED] or [REDACTED]',
    );
  });
});

describe('scrubEvent', () => {
  it('removes request secrets and identifying user fields and scrubs event strings', () => {
    const event = scrubEvent({
      message: 'Failure for ada@example.com from 192.0.2.10: token=SECRET',
      transaction: 'GET /users/ada@example.com?token=SECRET',
      request: {
        url: 'https://app.test/api/auth/verify-email?token=SECRET&email=ada%40example.com',
        cookies: { session: 'cookie-secret' },
        data: { password: 'hunter2' },
        env: { ACCESS_TOKEN: 'env-secret' },
        query_string: 'token=SECRET',
        headers: {
          Authorization: 'Bearer auth-secret',
          Cookie: 'sid=cookie-secret',
          'X-Auth-Token': 'header-secret',
          'X-Forwarded-For': '192.0.2.10',
          Referer: 'https://app.test/?email=ada%40example.com',
          'user-agent': 'Chrome',
        },
      },
      user: { id: 'u1', email: 'ada@example.com', ip_address: '192.0.2.10', username: 'ada' },
      tags: { email: 'ada@example.com', requestId: '192.0.2.10', password: 'secret' },
      extra: { password: 'hunter2', note: 'ada@example.com', nested: { sessionId: 'secret' } },
      exception: { values: [{ value: 'Bad token=SECRET for ada@example.com' }] },
      breadcrumbs: [
        {
          message: 'GET /x?code=123456 for 192.0.2.10',
          data: { apiKey: 'secret-key', email: 'ada@example.com', status: 200 },
        },
      ],
    });

    expect(JSON.stringify(event)).not.toMatch(
      /SECRET|hunter2|ada@example|192\.0\.2\.10|123456|auth-secret|cookie-secret|header-secret|env-secret/u,
    );
    expect(event.request?.headers).toEqual({
      Referer: 'https://app.test/?email=[REDACTED]',
      'user-agent': 'Chrome',
    });
    expect(event.request).not.toHaveProperty('cookies');
    expect(event.request).not.toHaveProperty('data');
    expect(event.request).not.toHaveProperty('env');
    expect(event.request).not.toHaveProperty('query_string');
    expect(event.request?.headers).not.toHaveProperty('X-Auth-Token');
    expect(event.user).toEqual({ id: 'u1' });
    expect(event.tags).toEqual({
      email: '[REDACTED]',
      requestId: '[REDACTED]',
      password: '[REDACTED]',
    });
    expect(event.extra).toEqual({
      password: '[REDACTED]',
      note: '[REDACTED]',
      nested: { sessionId: '[REDACTED]' },
    });
  });

  it('tolerates empty events', () => {
    expect(scrubEvent({})).toEqual({});
  });
});
