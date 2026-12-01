import { describe, expect, it } from 'vitest';

import { checkSlug, slugify } from './slug';

describe('slugify', () => {
  it.each([
    ['Acme Inc.', 'acme-inc'],
    ['Équipe Été 2026', 'equipe-ete-2026'],
    ['  --weird__name--  ', 'weird-name'],
    ['x'.repeat(60), 'x'.repeat(40)],
  ])('%s → %s', (input, expected) => expect(slugify(input)).toBe(expected));
});

describe('checkSlug', () => {
  it('accepts valid slugs and rejects malformed ones', () => {
    expect(checkSlug('acme-inc')).toBe('ok');
    expect(checkSlug('ab')).toBe('format');
    expect(checkSlug('Acme')).toBe('format');
    expect(checkSlug('a--b')).toBe('format');
    expect(checkSlug('-acme')).toBe('format');
  });

  it('rejects reserved route and locale names', () => {
    expect(checkSlug('admin')).toBe('reserved');
    expect(checkSlug('account')).toBe('reserved');
    expect(checkSlug('new-organization')).toBe('reserved');
    expect(checkSlug('fr')).toBe('format');
  });
});
