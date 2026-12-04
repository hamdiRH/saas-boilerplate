const BLOCKED = [
  '/change-password',
  '/change-email',
  '/delete-user',
  '/two-factor/enable',
  '/two-factor/disable',
  '/two-factor/generate-backup-codes',
  '/passkey/add-passkey',
  '/passkey/delete-passkey',
  '/link-social',
  '/unlink-account',
] as const;

export const isBlockedWhileImpersonating = (path: string) =>
  BLOCKED.some((blocked) => path === blocked || path.startsWith(`${blocked}/`));
