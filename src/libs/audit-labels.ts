const KNOWN = {
  'impersonation.start': 'impersonationStart',
  'impersonation.stop': 'impersonationStop',
  'org.delete': 'orgDelete',
  'org.ownership_transfer': 'orgOwnershipTransfer',
  'user.ban': 'userBan',
  'user.role_change': 'userRoleChange',
  'user.sessions_revoke': 'userSessionsRevoke',
  'user.unban': 'userUnban',
} as const;

export type AuditLabelKey = (typeof KNOWN)[keyof typeof KNOWN];

export function auditLabelKey(action: string): AuditLabelKey | null {
  return (KNOWN as Record<string, AuditLabelKey>)[action] ?? null;
}
