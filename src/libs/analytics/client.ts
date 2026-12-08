import type { AnalyticsEvents } from '@/libs/analytics/events';
import { analyticsUrl, posthogUiHost } from '@/libs/analytics/hosts';

const URL_PROPERTIES = ['$current_url', '$referrer', '$initial_current_url', '$initial_referrer'];

type PostHog = typeof import('posthog-js').default;

let posthog: PostHog | undefined;
let active = false;
let wanted = false;

export function isAnalyticsActive(): boolean {
  return active;
}

export async function activateAnalytics({
  key,
  host,
}: {
  key: string;
  host: string;
}): Promise<void> {
  wanted = true;
  if (!posthog) {
    const posthogModule = await import('posthog-js');
    const loaded = posthogModule.default;
    if (!wanted) {
      return;
    }
    loaded.init(key, {
      api_host: '/ingest',
      ui_host: posthogUiHost(host),
      capture_pageview: false,
      capture_pageleave: true,
      autocapture: false,
      disable_session_recording: true,
      person_profiles: 'identified_only',
      respect_dnt: true,
      // Reset and verification links carry secrets in the query string: never send them.
      before_send: (event) => {
        if (event) {
          for (const name of URL_PROPERTIES) {
            const value = event.properties[name];
            if (typeof value === 'string') {
              event.properties[name] = value.replace(/[?#].*$/u, '');
            }
          }
        }
        return event;
      },
    });
    posthog = loaded;
  }
  if (!wanted || !posthog) {
    return;
  }
  posthog.opt_in_capturing();
  active = true;
}

export function deactivateAnalytics(): void {
  wanted = false;
  if (!active || !posthog) {
    return;
  }
  posthog.opt_out_capturing();
  posthog.reset();
  active = false;
}

export function capturePageview(pathname: string): void {
  if (!active || !posthog) {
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
  if (!active || !posthog) {
    return;
  }
  posthog.capture(event, properties);
}

export function identifyUser(userId: string): void {
  if (!active || !posthog) {
    return;
  }
  posthog.identify(userId);
}

export function groupOrganization(orgId: string): void {
  if (!active || !posthog) {
    return;
  }
  posthog.group('organization', orgId);
}

export function resetAnalytics(): void {
  wanted = false;
  if (!active || !posthog) {
    return;
  }
  posthog.reset();
  posthog.opt_out_capturing();
  active = false;
}
