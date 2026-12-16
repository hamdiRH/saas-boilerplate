const KEYS: Record<string, string> = {
  EMAIL_NOT_VERIFIED: 'auth.errors.emailNotVerified',
  EMAIL_REJECTED: 'validation.emailRejected',
  INVALID_EMAIL_OR_PASSWORD: 'auth.errors.invalidCredentials',
  INVALID_PASSWORD: 'auth.errors.wrongPassword',
  INVALID_TOKEN: 'auth.errors.invalidToken',
  PASSWORD_TOO_LONG: 'validation.passwordMax',
  PASSWORD_TOO_SHORT: 'validation.passwordMin',
  SESSION_EXPIRED: 'auth.errors.freshRequired',
  SESSION_NOT_FRESH: 'auth.errors.freshRequired',
  TOKEN_EXPIRED: 'auth.errors.invalidToken',
  USER_ALREADY_EXISTS: 'auth.errors.userExists',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'auth.errors.userExists',
  AUTH_CANCELLED: 'auth.errors.passkeyCancelled',
  BANNED_USER: 'auth.errors.banned',
  BLOCKED_WHILE_IMPERSONATING: 'admin.user.blockedWhileImpersonating',
  INVALID_CODE: 'auth.errors.invalidCode',
  INVALID_BACKUP_CODE: 'auth.errors.invalidCode',
  INVALID_TWO_FACTOR_COOKIE: 'auth.errors.twoFactorExpired',
  SOLE_OWNER: 'org.errors.soleOwner',
  ORGANIZATION_ALREADY_EXISTS: 'org.create.slugTaken',
  ORGANIZATION_SLUG_ALREADY_TAKEN: 'org.create.slugTaken',
  SLUG_IS_TAKEN: 'org.create.slugTaken',
  YOU_HAVE_REACHED_THE_MAXIMUM_NUMBER_OF_ORGANIZATIONS: 'org.errors.limit',
  USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION: 'org.errors.alreadyMember',
  USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION: 'org.errors.alreadyInvited',
  INVITATION_EMAIL_FAILED: 'org.errors.inviteEmailFailed',
  INVITATION_NOT_FOUND: 'org.accept.invalid',
  YOU_ARE_NOT_THE_RECIPIENT_OF_THE_INVITATION: 'org.accept.wrongAccount',
  EMAIL_VERIFICATION_REQUIRED_BEFORE_ACCEPTING_OR_REJECTING_INVITATION:
    'auth.errors.emailNotVerified',
  EMAIL_VERIFICATION_REQUIRED_FOR_INVITATION: 'auth.errors.emailNotVerified',
  INVITER_IS_NO_LONGER_A_MEMBER_OF_THE_ORGANIZATION: 'org.accept.invalid',
};

interface AuthClientError {
  code?: string | undefined;
  status?: number | undefined;
}

/** Maps a Better Auth client error to a full i18n key. */
export function authErrorKey(
  error: AuthClientError | null | undefined,
  fallback = 'errors.internal',
): string {
  if (error?.status === 429) {
    return 'errors.rateLimited';
  }
  const key = error?.code ? KEYS[error.code] : undefined;
  if (key) {
    return key;
  }
  if (error?.status === 403) {
    return 'errors.forbidden';
  }
  return fallback;
}
