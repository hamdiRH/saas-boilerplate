'use client';

import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import type { ConsentChoice } from '@/libs/consent';
import {
  consentCookieString,
  DENIED,
  readConsentFromCookieHeader,
  resolveInitial,
} from '@/libs/consent';

type Status = 'unknown' | 'unset' | 'set';

interface ConsentContextValue {
  status: Status;
  choice: ConsentChoice;
  gpc: boolean;
  settingsOpen: boolean;
  acceptAll: () => void;
  rejectAll: () => void;
  save: (choice: ConsentChoice) => void;
  openSettings: () => void;
  closeSettings: () => void;
}

const ConsentContext = createContext<ConsentContextValue | null>(null);

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ status: Status; choice: ConsentChoice; gpc: boolean }>({
    status: 'unknown',
    choice: DENIED,
    gpc: false,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const gpc =
        (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
      // oxlint-disable-next-line unicorn/no-document-cookie
      const initial = resolveInitial({ cookie: readConsentFromCookieHeader(document.cookie), gpc });
      setState({ ...initial, gpc });
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  const save = useCallback((choice: ConsentChoice) => {
    setState((current) => {
      const effective = current.gpc ? { ...choice, analytics: false } : choice;
      // oxlint-disable-next-line unicorn/no-document-cookie
      document.cookie = consentCookieString(effective, {
        secure: window.location.protocol === 'https:',
      });
      return { ...current, status: 'set', choice: effective };
    });
    setSettingsOpen(false);
  }, []);

  const value = useMemo<ConsentContextValue>(
    () => ({
      ...state,
      settingsOpen,
      acceptAll: () => save({ analytics: true, replay: true }),
      rejectAll: () => save(DENIED),
      save,
      openSettings: () => setSettingsOpen(true),
      closeSettings: () => setSettingsOpen(false),
    }),
    [state, settingsOpen, save],
  );

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

export function useConsent(): ConsentContextValue {
  const value = useContext(ConsentContext);
  if (!value) {
    throw new Error('useConsent must be used inside <ConsentProvider>');
  }
  return value;
}
