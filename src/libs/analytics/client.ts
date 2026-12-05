import { posthog } from 'posthog-js';

import type { AnalyticsEvents } from '@/libs/analytics/events';
import { analyticsUrl, posthogUiHost } from '@/libs/analytics/hosts';

let active = false;

export function isAnalyticsActive(): boolean {
  return active;
}

export function activateAnalytics({ key, host }: { key: string; host: string }): void {
  if (!active) {
    posthog.init(key, {
      api_host: '/ingest',
      ui_host: posthogUiHost(host),
      capture_pageview: false,
      capture_pageleave: true,
      autocapture: false,
      disable_session_recording: true,
      person_profiles: 'identified_only',
      respect_dnt: true,
    });
  }
  posthog.opt_in_capturing();
  active = true;
}

export function deactivateAnalytics(): void {
  if (!active) {
    return;
  }
  posthog.opt_out_capturing();
  posthog.reset();
  active = false;
}

export function capturePageview(pathname: string): void {
  if (!active) {
    return;
  }
  const origin = typeof window === 'undefined' ? 'https://app.test' : window.location.origin;
  posthog.capture('$pageview', {
    $current_url: analyticsUrl(origin, pathname),
    $pathname: pathname.split(/[?#]/u)[0],
  });
}

export function trackEvent<E extends keyof AnalyticsEvents>(
  event: E,
  properties: AnalyticsEvents[E],
): void {
  if (!active) {
    return;
  }
  posthog.capture(event, properties);
}

export function identifyUser(userId: string): void {
  if (!active) {
    return;
  }
  posthog.identify(userId);
}

export function groupOrganization(orgId: string): void {
  if (!active) {
    return;
  }
  posthog.group('organization', orgId);
}

export function resetAnalytics(): void {
  if (!active) {
    return;
  }
  posthog.reset();
  posthog.opt_out_capturing();
  active = false;
}
