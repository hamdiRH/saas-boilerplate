'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useState } from 'react';

import { useConsent } from '@/components/consent/consent-provider';
import {
  activateAnalytics,
  capturePageview,
  deactivateAnalytics,
  isAnalyticsActive,
} from '@/libs/analytics/client';
import { Env } from '@/libs/env';

const AnalyticsReady = createContext(false);

export function useAnalyticsReady(): boolean {
  return useContext(AnalyticsReady);
}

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
  const [ready, setReady] = useState(false);
  const hasConsent = Boolean(key && status === 'set' && choice.analytics);

  useEffect(() => {
    if (!key || status !== 'set') {
      return;
    }
    if (choice.analytics) {
      void activateAnalytics({ key, host: Env.NEXT_PUBLIC_POSTHOG_HOST }).then(() => {
        const active = isAnalyticsActive();
        setReady(active);
        return active;
      });
    } else {
      deactivateAnalytics();
    }
  }, [key, status, choice.analytics]);

  const analyticsReady = hasConsent && ready && isAnalyticsActive();

  return (
    <AnalyticsReady.Provider value={analyticsReady}>
      {children}
      {analyticsReady ? <PageViews /> : null}
    </AnalyticsReady.Provider>
  );
}
