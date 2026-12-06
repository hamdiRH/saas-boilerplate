import { describe, expect, it } from 'vitest';

import { REQUEST_ID_HEADER, resolveRequestId, withRequestIdHeader } from './request-id';

describe('resolveRequestId', () => {
  it('keeps a well-formed incoming request ID', () => {
    expect(resolveRequestId('trace-12345678', () => 'generated-id')).toBe('trace-12345678');
  });

  it('replaces missing, malformed, or oversized IDs', () => {
    for (const invalid of [
      null,
      undefined,
      '',
      'short',
      'has spaces in it!',
      'line\nbreak',
      'x'.repeat(65),
    ]) {
      expect(resolveRequestId(invalid, () => 'generated-id')).toBe('generated-id');
    }
  });
});

it('copies headers before adding the request ID', () => {
  const original = new Headers({ 'x-existing': 'preserved' });

  const updated = withRequestIdHeader(original, 'trace-12345678');

  expect(updated.get(REQUEST_ID_HEADER)).toBe('trace-12345678');
  expect(updated.get('x-existing')).toBe('preserved');
  expect(original.has(REQUEST_ID_HEADER)).toBe(false);
});
