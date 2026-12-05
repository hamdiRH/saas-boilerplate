/* oxlint-disable react/todo -- Dynamic Sentry Replay import is consent-gated. */
'use client';

import { useEffect } from 'react';

import { useConsent } from '@/components/consent/consent-provider';
import { Env } from '@/libs/env';

export function SentryReplayConsent() {
  const { choice, status } = useConsent();

  useEffect(() => {
    if (!Env.NEXT_PUBLIC_SENTRY_DSN || status !== 'set') {
      return;
    }

    const syncReplay = async () => {
      const Sentry = await import('@sentry/nextjs');
      const replay = Sentry.getReplay();
      if (choice.replay) {
        if (replay) {
          void replay.start();
        } else {
          Sentry.addIntegration(
            Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true }),
          );
        }
      } else {
        void replay?.stop();
      }
    };

    void syncReplay();
  }, [choice.replay, status]);

  return null;
}
