import 'server-only';
import { cookies } from 'next/headers';
import { after } from 'next/server';
import { PostHog } from 'posthog-node';

import type { AnalyticsEvents } from '@/libs/analytics/events';
import { CONSENT_COOKIE, parseConsent } from '@/libs/consent';
import { Env } from '@/libs/env';

export async function trackServer<E extends keyof AnalyticsEvents>(
  distinctId: string,
  event: E,
  properties: AnalyticsEvents[E],
): Promise<void> {
  const key = Env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) {
    return;
  }

  const cookieStore = await cookies();
  const consent = parseConsent(cookieStore.get(CONSENT_COOKIE)?.value);
  if (!consent?.analytics) {
    return;
  }

  const client = new PostHog(key, {
    host: Env.NEXT_PUBLIC_POSTHOG_HOST,
    flushAt: 1,
    flushInterval: 0,
  });
  client.capture({ distinctId, event, properties });
  try {
    after(() => client.shutdown());
  } catch {
    await client.shutdown();
  }
}
