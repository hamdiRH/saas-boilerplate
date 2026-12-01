import { describe, expect, it } from 'vitest';

import { hasRole, rolesOf } from './org-members';

describe('organization roles', () => {
  it('parses comma-separated roles and ignores empty values', () => {
    expect(rolesOf('owner, admin,, member ')).toEqual(['owner', 'admin', 'member']);
    expect(rolesOf(null)).toEqual([]);
  });

  it('checks individual roles in a multi-role string', () => {
    expect(hasRole('owner,admin', 'admin')).toBe(true);
    expect(hasRole('member', 'owner')).toBe(false);
  });
});
