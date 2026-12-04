import { Env, IS_PRODUCTION } from '@/libs/env';

const SPOTLIGHT_DSN = 'https://spotlight@localhost/0';

export function isSpotlightEnabled(): boolean {
  return !IS_PRODUCTION && Env.NEXT_PUBLIC_SENTRY_SPOTLIGHT;
}

export function getSentryDsn(): string | undefined {
  return Env.NEXT_PUBLIC_SENTRY_DSN ?? (isSpotlightEnabled() ? SPOTLIGHT_DSN : undefined);
}

export function isSentryEnabled(): boolean {
  return getSentryDsn() !== undefined;
}
