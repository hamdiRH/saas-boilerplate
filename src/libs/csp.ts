import { splitLocale } from '@/libs/route-guard';

const STRICT_PREFIXES = [
  '/dashboard',
  '/admin',
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/reset-password',
  '/two-factor',
  '/verify-email',
  '/accept-invitation',
] as const;

export function usesStrictCsp(pathname: string): boolean {
  const { path } = splitLocale(pathname);
  return STRICT_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export interface CspInput {
  strict: boolean;
  dev: boolean;
  connectSources?: string[];
  reportUri: string;
  upgradeInsecure?: boolean;
}

export function buildCsp({
  strict,
  dev,
  connectSources = [],
  reportUri,
  upgradeInsecure = false,
}: CspInput): string {
  const scriptSrc = strict ? [`'self'`, `'unsafe-inline'`] : [`'self'`, `'unsafe-inline'`];
  if (dev) {
    scriptSrc.push(`'unsafe-eval'`);
  }

  const directives: Record<string, string[]> = {
    'default-src': [`'self'`],
    'script-src': scriptSrc,
    'style-src': [`'self'`, `'unsafe-inline'`],
    'img-src': [`'self'`, 'data:', 'blob:', 'https:'],
    'font-src': [`'self'`, 'data:'],
    'connect-src': [`'self'`, ...connectSources],
    'worker-src': [`'self'`, 'blob:'],
    'frame-ancestors': [`'none'`],
    'form-action': [`'self'`],
    'base-uri': [`'self'`],
    'object-src': [`'none'`],
    'report-uri': [reportUri],
  };

  const parts = Object.entries(directives).map(([name, values]) => `${name} ${values.join(' ')}`);
  if (upgradeInsecure) {
    parts.push('upgrade-insecure-requests');
  }
  return parts.join('; ');
}

export function connectSourcesFor({
  sentryDsn,
  spotlight,
  dev,
}: {
  sentryDsn?: string;
  spotlight: boolean;
  dev: boolean;
}): string[] {
  const sources: string[] = [];
  if (sentryDsn) {
    try {
      sources.push(new URL(sentryDsn).origin);
    } catch {
      // A malformed DSN is not a reason to open the policy.
    }
  }
  if (dev && spotlight) {
    sources.push('http://localhost:8969');
  }
  return sources;
}
