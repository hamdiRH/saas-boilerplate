import { createAccessControl } from 'better-auth/plugins/access';

import { rolesOf } from '@/libs/org-members';

export const statements = {
  organization: ['update', 'delete'],
  member: ['create', 'update', 'delete'],
  invitation: ['create', 'cancel'],
  project: ['create', 'read', 'update', 'delete'],
} as const;

export const ac = createAccessControl(statements);

export const roles = {
  owner: ac.newRole({
    organization: ['update', 'delete'],
    member: ['create', 'update', 'delete'],
    invitation: ['create', 'cancel'],
    project: ['create', 'read', 'update', 'delete'],
  }),
  admin: ac.newRole({
    organization: ['update'],
    member: ['create', 'update', 'delete'],
    invitation: ['create', 'cancel'],
    project: ['create', 'read', 'update', 'delete'],
  }),
  member: ac.newRole({
    project: ['create', 'read', 'update'],
  }),
};

export type RoleName = keyof typeof roles;
export type PermissionRequest = {
  [Resource in keyof typeof statements]?: (typeof statements)[Resource][number][];
};

export function hasPermission(
  role: string | null | undefined,
  request: PermissionRequest,
): boolean {
  return rolesOf(role).some((name) => {
    const definition = Object.hasOwn(roles, name) ? roles[name as RoleName] : undefined;
    return definition?.authorize(request).success ?? false;
  });
}
