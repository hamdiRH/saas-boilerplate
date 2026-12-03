export type Coverage =
  | { kind: 'public' }
  | { kind: 'matrix'; requirement: string }
  | { kind: 'exempt'; reason: string };

export const ACTION_REGISTRY: Record<string, Coverage> = {
  submitContact: { kind: 'public' },

  changePassword: { kind: 'matrix', requirement: 'signed in' },
  revokeSession: { kind: 'matrix', requirement: 'signed in; only own sessions' },
  revokeOtherSessions: { kind: 'matrix', requirement: 'signed in' },
  deletePasskey: {
    kind: 'exempt',
    reason:
      'Requires a real WebAuthn credential; requireFreshSession and e2e/auth-advanced.spec.ts cover the flow.',
  },

  createProject: { kind: 'matrix', requirement: 'org member with project:create' },
  updateProject: { kind: 'matrix', requirement: 'org member with project:update' },
  deleteProject: { kind: 'matrix', requirement: 'org member with project:delete' },

  deleteOrganization: { kind: 'matrix', requirement: 'owner + fresh session + typed name' },
  updateMemberRole: { kind: 'matrix', requirement: 'member:update + manage-target rules' },
  removeMember: { kind: 'matrix', requirement: 'member:delete + manage-target rules' },
  transferOwnership: { kind: 'matrix', requirement: 'owner + fresh session' },
  leaveOrganization: {
    kind: 'exempt',
    reason:
      'The last-owner rule is covered by src/libs/org-members.test.ts and the flow by e2e/tenancy.spec.ts.',
  },

  banUser: { kind: 'matrix', requirement: 'platform admin' },
  unbanUser: { kind: 'matrix', requirement: 'platform admin' },
  revokeUserSessions: { kind: 'matrix', requirement: 'platform admin' },
  setUserRole: { kind: 'matrix', requirement: 'platform admin' },
  startImpersonation: {
    kind: 'matrix',
    requirement: 'platform admin; success path in e2e/admin.spec.ts',
  },
  stopImpersonation: { kind: 'matrix', requirement: 'signed in and impersonating' },

  subscribePush: { kind: 'matrix', requirement: 'signed in; push feature enabled' },
  unsubscribePush: { kind: 'matrix', requirement: 'signed in; own subscriptions only' },
  sendTestPush: { kind: 'matrix', requirement: 'signed in; push feature enabled' },
};
