export const CONSENT_COOKIE = 'consent';
export const CONSENT_VERSION = 1;
const MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

export interface ConsentChoice {
  analytics: boolean;
  replay: boolean;
}
export const DENIED: ConsentChoice = { analytics: false, replay: false };

export function serializeConsent(choice: ConsentChoice, now = Date.now()): string {
  return encodeURIComponent(JSON.stringify({ v: CONSENT_VERSION, ts: now, ...choice }));
}

export function parseConsent(raw: string | null | undefined): ConsentChoice | null {
  if (!raw) {
    return null;
  }
  try {
    const data = JSON.parse(decodeURIComponent(raw)) as Record<string, unknown>;
    if (
      data.v !== CONSENT_VERSION ||
      typeof data.analytics !== 'boolean' ||
      typeof data.replay !== 'boolean'
    ) {
      return null;
    }
    return { analytics: data.analytics, replay: data.replay };
  } catch {
    return null;
  }
}

export function readConsentFromCookieHeader(header: string | null | undefined): string | undefined {
  return new RegExp(`(?:^|;\\s*)${CONSENT_COOKIE}=([^;]*)`, 'u').exec(header ?? '')?.[1];
}

export function consentCookieString(
  choice: ConsentChoice,
  { secure }: { secure: boolean },
  now?: number,
): string {
  return `${CONSENT_COOKIE}=${serializeConsent(choice, now)}; Path=/; Max-Age=${MAX_AGE_SECONDS}; SameSite=Lax${secure ? '; Secure' : ''}`;
}

export function resolveInitial({ cookie, gpc }: { cookie: string | undefined; gpc: boolean }): {
  status: 'set' | 'unset';
  choice: ConsentChoice;
} {
  const stored = parseConsent(cookie);
  if (stored) {
    return { status: 'set', choice: gpc ? { ...stored, analytics: false } : stored };
  }
  if (gpc) {
    return { status: 'set', choice: DENIED };
  }
  return { status: 'unset', choice: DENIED };
}
