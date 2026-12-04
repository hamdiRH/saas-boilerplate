import { AsyncLocalStorage } from 'node:async_hooks';

import {
  configureSync,
  getAnsiColorFormatter,
  getConsoleSink,
  getJsonLinesFormatter,
  getLogger as getBaseLogger,
} from '@logtape/logtape';

import { Env } from '@/libs/env';
import type { FlushableSink } from '@/libs/logger-betterstack';
import { createBetterStackSink } from '@/libs/logger-betterstack';
import { withRedaction } from '@/libs/logger-redaction';

type LogCategory = 'app' | 'auth' | 'db' | 'email' | 'security' | 'http';
interface LogRuntime {
  __betterStackSink?: FlushableSink;
  __logtapeConfigured?: boolean;
}

// Configure ONCE, even with Next.js hot reload / multiple bundles.
const globalForLog = globalThis as unknown as LogRuntime;

if (!globalForLog.__logtapeConfigured) {
  const consoleSink = withRedaction(
    getConsoleSink({
      // Pretty in dev, machine-readable JSON lines in production
      formatter: Env.NODE_ENV === 'production' ? getJsonLinesFormatter() : getAnsiColorFormatter(),
    }),
  );
  const betterStack =
    Env.BETTER_STACK_SOURCE_TOKEN && Env.BETTER_STACK_INGESTING_HOST
      ? createBetterStackSink({
          endpoint: `https://${Env.BETTER_STACK_INGESTING_HOST}`,
          token: Env.BETTER_STACK_SOURCE_TOKEN,
        })
      : undefined;
  const betterStackSink = betterStack ? withRedaction(betterStack) : consoleSink;

  configureSync({
    contextLocalStorage: new AsyncLocalStorage<Record<string, unknown>>(),
    loggers: [
      {
        category: ['app'],
        lowestLevel: Env.LOG_LEVEL,
        sinks: betterStack ? ['console', 'betterstack'] : ['console'],
      },
      { category: ['logtape', 'meta'], lowestLevel: 'warning', sinks: ['console'] },
    ],
    sinks: {
      console: consoleSink,
      betterstack: betterStackSink,
    },
  });
  globalForLog.__betterStackSink = betterStack;
  globalForLog.__logtapeConfigured = true;
}

export async function flushLogs(): Promise<void> {
  await globalForLog.__betterStackSink?.flush();
}

export function getLogger(category: LogCategory = 'app') {
  return category === 'app' ? getBaseLogger(['app']) : getBaseLogger(['app', category]);
}
