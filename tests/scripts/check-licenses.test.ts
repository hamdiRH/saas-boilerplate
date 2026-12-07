import { describe, expect, it } from 'vitest';

import { findProblems, isAllowed } from '../../scripts/check-licenses';

describe('isAllowed', () => {
  it('accepts permissive licences and OR-expressions with one allowed term', () => {
    expect(isAllowed('MIT')).toBe(true);
    expect(isAllowed('(MIT OR GPL-3.0)')).toBe(true);
    expect(isAllowed('Apache-2.0 AND MIT')).toBe(true);
  });

  it('rejects copyleft/unknown licences and AND-expressions with a bad term', () => {
    expect(isAllowed('GPL-3.0')).toBe(false);
    expect(isAllowed('AGPL-3.0-only')).toBe(false);
    expect(isAllowed('MIT AND GPL-3.0')).toBe(false);
    expect(isAllowed('UNLICENSED')).toBe(false);
  });
});

describe('findProblems', () => {
  const byLicense = {
    MIT: [{ name: 'fine' }],
    'LGPL-3.0': [{ name: 'libvips' }, { name: 'other' }],
  };

  it('lists packages with a disallowed licence', () => {
    expect(findProblems(byLicense, {})).toEqual(['libvips (LGPL-3.0)', 'other (LGPL-3.0)']);
  });

  it('skips documented exceptions', () => {
    expect(findProblems(byLicense, { libvips: 'dynamically linked' })).toEqual([
      'other (LGPL-3.0)',
    ]);
  });
});
