/** Better Auth stores roles as a string; several roles may be comma-separated. */
export const rolesOf = (role: string | null | undefined): string[] =>
  (role ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

export const hasRole = (role: string | null | undefined, wanted: string): boolean =>
  rolesOf(role).includes(wanted);

export interface MemberLike {
  id: string;
  role: string;
}

export function wouldLeaveNoOwner(
  members: MemberLike[],
  targetId: string,
  nextRole?: string,
): boolean {
  const owners = members.filter((item) => hasRole(item.role, 'owner'));
  if (!owners.some((item) => item.id === targetId)) {
    return false;
  }
  if (nextRole !== undefined && hasRole(nextRole, 'owner')) {
    return false;
  }
  return owners.length <= 1;
}

const ROLE_RANK: Record<string, number> = { owner: 3, admin: 2, member: 1 };

function rank(role: string): number {
  return Math.max(0, ...rolesOf(role).map((value) => ROLE_RANK[value] ?? 0));
}

export function canManageTarget(actorRole: string, targetRole: string): boolean {
  if (hasRole(actorRole, 'owner')) {
    return true;
  }
  return rank(actorRole) > rank(targetRole);
}

export function assignableRoles(actorRole: string): ('admin' | 'member')[] {
  if (hasRole(actorRole, 'owner')) {
    return ['admin', 'member'];
  }
  if (hasRole(actorRole, 'admin')) {
    return ['member'];
  }
  return [];
}

export function displayRole(role: string): 'owner' | 'admin' | 'member' {
  if (hasRole(role, 'owner')) {
    return 'owner';
  }
  if (hasRole(role, 'admin')) {
    return 'admin';
  }
  return 'member';
}
