import { describe, expect, it } from 'vitest';

import { hasPermission } from './permissions';

describe('hasPermission', () => {
  it('applies the owner, admin, and member role definitions', () => {
    expect(hasPermission('owner', { organization: ['delete'] })).toBe(true);
    expect(hasPermission('admin', { organization: ['delete'] })).toBe(false);
    expect(hasPermission('member', { project: ['delete'] })).toBe(false);
  });

  it('denies unknown, missing, and inherited object-property roles', () => {
    expect(hasPermission('superuser', { project: ['read'] })).toBe(false);
    expect(hasPermission('toString', { project: ['read'] })).toBe(false);
    expect(hasPermission(null, { project: ['read'] })).toBe(false);
  });

  it('requires every requested permission for a single role', () => {
    expect(hasPermission('member', { project: ['read', 'delete'] })).toBe(false);
    expect(hasPermission('member', { project: ['read', 'update'] })).toBe(true);
  });

  it('allows any one of the comma-separated roles to grant all permissions', () => {
    expect(hasPermission('member,admin', { member: ['delete'] })).toBe(true);
    expect(hasPermission('member,unknown', { member: ['delete'] })).toBe(false);
  });
});
