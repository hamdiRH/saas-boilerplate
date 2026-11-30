'use client';

import { useEffect, useEffectEvent } from 'react';

import { authClient } from '@/libs/auth-client';

/** Starts a conditional WebAuthn request; calls `onSuccess` if the user picks a passkey. */
export function usePasskeyAutofill(onSuccess: () => void) {
  const handleSuccess = useEffectEvent(onSuccess);

  useEffect(() => {
    let active = true;

    async function start() {
      if (typeof PublicKeyCredential === 'undefined') {
        return;
      }
      if (!(await PublicKeyCredential.isConditionalMediationAvailable?.())) {
        return;
      }

      const { error } = await authClient.signIn.passkey({ autoFill: true });
      // Errors here are normal (user ignored the dropdown, page navigated) → stay silent
      if (!error && active) {
        handleSuccess();
      }
    }

    void start();
    return () => {
      active = false;
    };
  }, []);
}
