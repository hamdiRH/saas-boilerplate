import { describe, expect, it } from 'vitest';

import type { MemberLike } from './org-members';
import {
  assignableRoles,
  canManageTarget,
  hasRole,
  rolesOf,
  wouldLeaveNoOwner,
} from './org-members';

const members: MemberLike[] = [
  { id: 'a', role: 'owner' },
  { id: 'b', role: 'admin' },
  { id: 'c', role: 'member' },
];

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

describe('wouldLeaveNoOwner', () => {
  it('blocks removing or demoting the only owner', () => {
    expect(wouldLeaveNoOwner(members, 'a')).toBe(true);
    expect(wouldLeaveNoOwner(members, 'a', 'admin')).toBe(true);
  });

  it('allows changes that keep an owner', () => {
    expect(wouldLeaveNoOwner(members, 'a', 'owner')).toBe(false);
    expect(wouldLeaveNoOwner(members, 'b')).toBe(false);
    expect(wouldLeaveNoOwner(members, 'c', 'admin')).toBe(false);
    expect(wouldLeaveNoOwner([...members, { id: 'd', role: 'owner' }], 'a')).toBe(false);
  });
});

describe('canManageTarget and assignableRoles', () => {
  it('allows owners to manage everyone', () => {
    expect(canManageTarget('owner', 'owner')).toBe(true);
    expect(canManageTarget('owner', 'admin')).toBe(true);
  });

  it('allows admins to manage members only', () => {
    expect(canManageTarget('admin', 'member')).toBe(true);
    expect(canManageTarget('admin', 'admin')).toBe(false);
    expect(canManageTarget('admin', 'owner')).toBe(false);
  });

  it('allows members to manage nobody', () => {
    expect(canManageTarget('member', 'member')).toBe(false);
    expect(assignableRoles('member')).toEqual([]);
  });

  it('assigns only roles below the actor', () => {
    expect(assignableRoles('owner')).toEqual(['admin', 'member']);
    expect(assignableRoles('admin')).toEqual(['member']);
  });
});
