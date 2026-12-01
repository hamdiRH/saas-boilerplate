import { describe, expect, it } from 'vitest';

import { isPlatformAdmin } from './platform-admin';

describe('isPlatformAdmin', () => {
  it('recognizes the admin role among single and multiple roles', () => {
    expect(isPlatformAdmin({ role: 'admin' })).toBe(true);
    expect(isPlatformAdmin({ role: 'user, admin' })).toBe(true);
    expect(isPlatformAdmin({ role: 'user' })).toBe(false);
    expect(isPlatformAdmin({ role: null })).toBe(false);
  });
});
