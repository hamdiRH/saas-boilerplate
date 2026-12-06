import { beforeEach, describe, expect, it, vi } from 'vitest';

import { POST } from './route';

const warning = vi.hoisted(() => vi.fn());

vi.mock('@/libs/logger', () => ({ getLogger: () => ({ warning }) }));

beforeEach(() => {
  warning.mockReset();
});

const post = (body: string) =>
  POST(
    new Request('http://localhost/api/csp-report', {
      method: 'POST',
      body,
      headers: { 'content-length': String(body.length) },
    }),
  );

describe('POST /api/csp-report', () => {
  it('logs a clipped violation and answers 204', async () => {
    const response = await post(
      JSON.stringify({
        'csp-report': {
          'violated-directive': 'script-src',
          'blocked-uri': 'inline',
          'document-uri': `https://x/${'a'.repeat(500)}`,
        },
      }),
    );

    expect(response.status).toBe(204);
    expect(warning).toHaveBeenCalledOnce();
    const properties = warning.mock.calls.at(0)?.[1] as { document: string } | undefined;
    expect(properties?.document.length).toBeLessThanOrEqual(200);
  });

  it('survives garbage and rejects oversized bodies', async () => {
    const malformed = await post('{not json');
    const oversized = await post('x'.repeat(20_000));
    expect(malformed.status).toBe(204);
    expect(oversized.status).toBe(413);
  });
});
