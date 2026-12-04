import * as Sentry from '@sentry/nextjs';

import { IS_PRODUCTION } from '@/libs/env';
import { getSentryDsn, isSpotlightEnabled } from '@/libs/sentry-config';
import { scrubEvent } from '@/libs/sentry-scrub';

const dsn = getSentryDsn();

if (dsn) {
  Sentry.init({
    dsn,
    environment: IS_PRODUCTION ? 'production' : 'development',
    tracesSampleRate: IS_PRODUCTION ? 0.1 : 1,
    beforeSend: (event) => scrubEvent(event),
    beforeSendTransaction: (event) => scrubEvent(event),
    ...(isSpotlightEnabled() ? { integrations: [Sentry.spotlightIntegration()] } : {}),
  });
}
