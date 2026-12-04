import * as Sentry from '@sentry/nextjs';

import { Env } from '@/libs/env';

if (Env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: Env.NEXT_PUBLIC_SENTRY_DSN,
    environment: Env.NODE_ENV,
    tracesSampleRate: Env.NODE_ENV === 'production' ? 0.1 : 1,
  });
}
