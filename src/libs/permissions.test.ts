import { describe, expect, it } from 'vitest';

import { hasPermission, roles, statements } from './permissions';
import type { PermissionRequest, RoleName } from './permissions';

const T = true;
const F = false;

const MATRIX: Record<RoleName, Record<string, boolean>> = {
  owner: {
    'organization:update': T,
    'organization:delete': T,
    'member:create': T,
    'member:update': T,
    'member:delete': T,
    'invitation:create': T,
    'invitation:cancel': T,
    'project:create': T,
    'project:read': T,
    'project:update': T,
    'project:delete': T,
  },
  admin: {
    'organization:update': T,
    'organization:delete': F,
    'member:create': T,
    'member:update': T,
    'member:delete': T,
    'invitation:create': T,
    'invitation:cancel': T,
    'project:create': T,
    'project:read': T,
    'project:update': T,
    'project:delete': T,
  },
  member: {
    'organization:update': F,
    'organization:delete': F,
    'member:create': F,
    'member:update': F,
    'member:delete': F,
    'invitation:create': F,
    'invitation:cancel': F,
    'project:create': T,
    'project:read': T,
    'project:update': T,
    'project:delete': F,
  },
};

const allPermissions = Object.entries(statements).flatMap(([resource, actions]) =>
  actions.map((action) => `${resource}:${action}`),
);

describe('permission matrix', () => {
  it('has a row for every permission and every role', () => {
    for (const role of Object.keys(roles) as RoleName[]) {
      expect(Object.keys(MATRIX[role]).toSorted()).toEqual(allPermissions.toSorted());
    }
  });

  for (const role of Object.keys(MATRIX) as RoleName[]) {
    describe(role, () => {
      it.each(allPermissions)('%s', (permission) => {
        const [resource, action] = permission.split(':') as [keyof typeof statements, string];
        const request = { [resource]: [action] } as PermissionRequest;
        expect(hasPermission(role, request), `${role} ${permission}`).toBe(
          MATRIX[role][permission],
        );
      });
    });
  }
});

describe('permission edge cases', () => {
  it('denies unknown, empty, missing, and inherited object-property roles', () => {
    for (const role of ['superuser', 'toString', '', null, undefined]) {
      expect(hasPermission(role, { project: ['read'] })).toBe(false);
    }
  });

  it('requires every requested permission and unions comma-separated roles', () => {
    expect(hasPermission('member', { project: ['read', 'delete'] })).toBe(false);
    expect(hasPermission('member,admin', { member: ['delete'] })).toBe(true);
  });
});
