import { CONSENT_VERSION } from '../../src/libs/consent';

const deniedChoice = { analytics: false, replay: false };

export const consentCookie = (baseURL: string, choice = deniedChoice) => ({
  name: 'consent',
  value: encodeURIComponent(JSON.stringify({ v: CONSENT_VERSION, ts: 0, ...choice })),
  url: baseURL,
});
