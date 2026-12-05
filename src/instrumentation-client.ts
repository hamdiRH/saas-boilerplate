import type { RouterTransitionType } from 'next';

import { IS_PRODUCTION } from '@/libs/env';
import { getSentryDsn, isSpotlightEnabled } from '@/libs/sentry-config';
import { scrubEvent } from '@/libs/sentry-scrub';

const dsn = getSentryDsn();
const privateRoutePrefixes = [
  '/accept-invitation',
  '/admin',
  '/dashboard',
  '/forgot-password',
  '/reset-password',
  '/sign-in',
  '/sign-up',
  '/two-factor',
  '/verify-email',
];
type SentryClient = typeof import('@sentry/nextjs');

let sentryClient: SentryClient | undefined;
let initialization: Promise<void> | undefined;

function isMarketingPath(pathname: string): boolean {
  const path = pathname.replace(/^\/[a-z]{2}(?:-[a-z]{2})?(?=\/|$)/u, '') || '/';
  return !privateRoutePrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function initializeSentryClient(): Promise<void> {
  if (!dsn) {
    return Promise.resolve();
  }
  if (!initialization) {
    initialization = (async () => {
      const client = await import('@sentry/nextjs');
      sentryClient = client;
      client.init({
        dsn,
        environment: IS_PRODUCTION ? 'production' : 'development',
        tracesSampleRate: IS_PRODUCTION ? 0.1 : 1,
        replaysSessionSampleRate: 0,
        replaysOnErrorSampleRate: 1,
        beforeSend: (event) => scrubEvent(event),
        beforeSendTransaction: (event) => scrubEvent(event),
        ...(isSpotlightEnabled() ? { integrations: [client.spotlightBrowserIntegration()] } : {}),
      });
    })();
  }
  return initialization;
}

if (dsn) {
  const shouldDefer =
    typeof window !== 'undefined' &&
    isMarketingPath(window.location.pathname) &&
    document.readyState !== 'complete';
  if (shouldDefer) {
    window.addEventListener('load', initializeSentryClient, { once: true });
  } else {
    void initializeSentryClient();
  }
}

async function captureRouterTransition(url: string, navigationType: RouterTransitionType) {
  await initializeSentryClient();
  sentryClient?.captureRouterTransitionStart(url, navigationType);
}

export function onRouterTransitionStart(url: string, navigationType: RouterTransitionType): void {
  if (!dsn || (isMarketingPath(new URL(url, window.location.origin).pathname) && !initialization)) {
    return;
  }
  void captureRouterTransition(url, navigationType);
}
