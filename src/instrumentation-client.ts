import { init } from '@sentry/nextjs';

import { Env, IS_PRODUCTION } from '@/libs/env';

if (Env.NEXT_PUBLIC_SENTRY_DSN) {
  init({
    dsn: Env.NEXT_PUBLIC_SENTRY_DSN,
    environment: IS_PRODUCTION ? 'production' : 'development',
    tracesSampleRate: IS_PRODUCTION ? 0.1 : 1,
  });
}

export { captureRouterTransitionStart as onRouterTransitionStart } from '@sentry/nextjs';
