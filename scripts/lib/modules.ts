export interface ModuleDef {
  id: string;
  description: string;
  delete: string[];
  deleteMatching?: { dir: string; suffix: string }[];
  stubs?: Record<string, string>;
  append?: Record<string, string>;
  replace?: Record<string, [from: string, to: string][]>;
  dependencies?: string[];
  dependencyPrefixes?: string[];
  scripts?: string[];
}

export const MODULES: ModuleDef[] = [
  {
    id: 'sentry',
    description: 'Error tracking, source maps, Spotlight, Session Replay',
    delete: [
      'src/instrumentation.ts',
      'src/instrumentation-client.ts',
      'src/instrumentation.test.ts',
      'src/sentry.server.config.ts',
      'src/libs/sentry-config.ts',
      'src/libs/sentry-config.test.ts',
      'src/libs/sentry-scrub.ts',
      'src/libs/sentry-scrub.test.ts',
      'src/libs/sentry.test.ts',
    ],
    stubs: {
      'src/libs/sentry.ts': `/* oxlint-disable no-empty-function -- Left by pnpm init:template --remove: keeps call sites compiling. */
interface Context {
  requestId?: string;
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
}

export function setRequestTag(_requestId: string): void {}

export function reportError(_error: unknown, _context: Context = {}): void {}
`,
      'src/components/consent/sentry-replay-consent.tsx': `export function SentryReplayConsent() {
  return null;
}
`,
    },
    append: { 'next.config.ts': '\nexport default config;\n' },
    dependencies: ['@sentry/nextjs', '@spotlightjs/spotlight'],
    scripts: ['spotlight'],
  },
  {
    id: 'posthog',
    description: 'Consent-gated product analytics',
    delete: [
      'src/libs/analytics/hosts.ts',
      'src/libs/analytics/hosts.test.ts',
      'src/libs/analytics/client.test.ts',
      'src/libs/analytics/server.test.ts',
      'src/components/analytics/analytics-provider.test.tsx',
      'e2e/analytics.spec.ts',
    ],
    stubs: {
      'src/libs/analytics/client.ts': `/* oxlint-disable no-empty-function -- Left by pnpm init:template --remove: keeps call sites compiling. */
import type { AnalyticsEvents } from '@/libs/analytics/events';

export function trackEvent<E extends keyof AnalyticsEvents>(
  _event: E,
  _properties: AnalyticsEvents[E],
): void {}

export function identifyUser(_userId: string): void {}

export function groupOrganization(_orgId: string): void {}

export function resetAnalytics(): void {}
`,
      'src/libs/analytics/server.ts': `/* oxlint-disable no-empty-function -- Left by pnpm init:template --remove: keeps call sites compiling. */
import type { AnalyticsEvents } from '@/libs/analytics/events';

export async function trackServer<E extends keyof AnalyticsEvents>(
  _distinctId: string,
  _event: E,
  _properties: AnalyticsEvents[E],
): Promise<void> {}
`,
      'src/components/analytics/analytics-provider.tsx': `import type { ReactNode } from 'react';

export function useAnalyticsReady(): boolean {
  return false;
}

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  return children;
}
`,
    },
    replace: { 'src/libs/consent.ts': [['export const CONSENT_COOKIE', 'const CONSENT_COOKIE']] },
    dependencies: ['posthog-js', 'posthog-node'],
  },
  {
    id: 'better-stack',
    description: 'Log shipping to Better Stack',
    delete: ['src/libs/logger-betterstack.test.ts'],
    stubs: {
      'src/libs/logger-betterstack.ts': `/* oxlint-disable no-empty-function -- Left by pnpm init:template --remove: keeps call sites compiling. */
import type { LogRecord, Sink } from '@logtape/logtape';

export type FlushableSink = Sink & { flush: () => Promise<void> };

export function createBetterStackSink(_options: {
  endpoint: string;
  token: string;
}): FlushableSink {
  const sink = ((_record: LogRecord) => {}) as FlushableSink;
  sink.flush = async () => {};
  return sink;
}
`,
    },
  },
  {
    id: 'arcjet',
    description: 'Bot detection, shield, rate limits, email validation',
    delete: [
      'src/libs/arcjet-routes.ts',
      'src/libs/arcjet-routes.test.ts',
      'src/libs/request-body.ts',
      'src/libs/request-body.test.ts',
      'src/libs/arcjet.test.ts',
      'src/libs/arcjet-decision.test.ts',
    ],
    stubs: {
      'src/libs/arcjet-decision.ts': `export type Verdict =
  | { allowed: true }
  | {
      allowed: false;
      reason: 'rate_limit' | 'bot' | 'shield' | 'email' | 'other';
      status: 400 | 403 | 429;
    };
`,
      'src/libs/arcjet.ts': `/* oxlint-disable no-empty-function -- Left by pnpm init:template --remove: keeps call sites compiling. */
import type { Verdict } from '@/libs/arcjet-decision';

export function protectRequest(_request: Request, _input: { pathname: string }): Promise<Verdict> {
  return Promise.resolve({ allowed: true });
}
`,
    },
    dependencies: ['@arcjet/next'],
  },
  {
    id: 'checkly',
    description: 'Monitoring as code',
    delete: ['checkly.config.ts', '__checks__/', '.github/workflows/checkly.yml'],
    dependencies: ['checkly'],
    scripts: ['checkly:test', 'checkly:deploy'],
  },
  {
    id: 'crowdin',
    description: 'Translation sync',
    delete: ['crowdin.yml', 'src/config/crowdin-config.test.ts', '.github/workflows/crowdin.yml'],
  },
  {
    id: 'storybook',
    description: 'Component workshop',
    delete: ['.storybook/'],
    deleteMatching: [{ dir: 'src', suffix: '.stories.tsx' }],
    dependencies: ['storybook'],
    dependencyPrefixes: ['@storybook/'],
    scripts: ['storybook', 'build-storybook'],
  },
];

export const ALL_MODULE_IDS = MODULES.map((module) => module.id);
