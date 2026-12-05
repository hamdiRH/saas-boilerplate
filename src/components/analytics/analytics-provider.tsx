'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useEffect } from 'react';

import { useConsent } from '@/components/consent/consent-provider';
import { activateAnalytics, capturePageview, deactivateAnalytics } from '@/libs/analytics/client';
import { Env } from '@/libs/env';

function PageViews() {
  const pathname = usePathname();
  useEffect(() => {
    capturePageview(pathname);
  }, [pathname]);
  return null;
}

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const { status, choice } = useConsent();
  const key = Env.NEXT_PUBLIC_POSTHOG_KEY;
  const ready = Boolean(key && status === 'set' && choice.analytics);

  useEffect(() => {
    if (!key || status !== 'set') {
      return;
    }
    if (choice.analytics) {
      activateAnalytics({ key, host: Env.NEXT_PUBLIC_POSTHOG_HOST });
    } else {
      deactivateAnalytics();
    }
  }, [key, status, choice.analytics]);

  return (
    <>
      {children}
      {ready ? <PageViews /> : null}
    </>
  );
}
