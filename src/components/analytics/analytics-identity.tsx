'use client';

import { useEffect } from 'react';

import { useAnalyticsReady } from '@/components/analytics/analytics-provider';
import { groupOrganization, identifyUser } from '@/libs/analytics/client';

export function AnalyticsIdentity({ userId, orgId }: { userId: string; orgId?: string }) {
  const ready = useAnalyticsReady();

  useEffect(() => {
    if (!ready) {
      return;
    }
    identifyUser(userId);
    if (orgId) {
      groupOrganization(orgId);
    }
  }, [ready, userId, orgId]);

  return null;
}
