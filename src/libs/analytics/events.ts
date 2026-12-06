export interface AnalyticsEvents {
  user_signed_up: { method: 'password' | 'magic_link' | 'social' };
  user_signed_in: {
    method: 'password' | 'magic_link' | 'passkey' | 'social' | 'two_factor';
  };
  org_created: { via: 'form' };
  member_invited: { role: 'admin' | 'member' };
  project_created: { status: 'active' | 'archived' };
}
