import { init, spotlightBrowserIntegration } from '@sentry/nextjs';

import { IS_PRODUCTION } from '@/libs/env';
import { getSentryDsn, isSpotlightEnabled } from '@/libs/sentry-config';
import { scrubEvent } from '@/libs/sentry-scrub';

const dsn = getSentryDsn();

if (dsn) {
  init({
    dsn,
    environment: IS_PRODUCTION ? 'production' : 'development',
    tracesSampleRate: IS_PRODUCTION ? 0.1 : 1,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 1,
    beforeSend: (event) => scrubEvent(event),
    beforeSendTransaction: (event) => scrubEvent(event),
    ...(isSpotlightEnabled() ? { integrations: [spotlightBrowserIntegration()] } : {}),
  });
}

export { captureRouterTransitionStart as onRouterTransitionStart } from '@sentry/nextjs';
