import { AsyncLocalStorage } from 'node:async_hooks';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const betterStackSink = Object.assign(vi.fn(), {
    flush: vi.fn().mockResolvedValue(undefined),
  });

  return {
    betterStackSink,
    configureSync: vi.fn(),
    consoleSink: vi.fn(),
    createBetterStackSink: vi.fn(() => betterStackSink),
    env: {
      BETTER_STACK_INGESTING_HOST: undefined as string | undefined,
      BETTER_STACK_SOURCE_TOKEN: undefined as string | undefined,
      LOG_LEVEL: 'info',
      NODE_ENV: 'test',
    },
  };
});

vi.mock('@logtape/logtape', () => ({
  configureSync: mocks.configureSync,
  getAnsiColorFormatter: vi.fn(),
  getConsoleSink: () => mocks.consoleSink,
  getJsonLinesFormatter: vi.fn(),
  getLogger: vi.fn(),
}));
vi.mock('@/libs/env', () => ({ Env: mocks.env }));
vi.mock('@/libs/logger-betterstack', () => ({
  createBetterStackSink: mocks.createBetterStackSink,
}));
vi.mock('@/libs/logger-redaction', () => ({
  withRedaction: (sink: unknown) => sink,
}));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  Object.assign(mocks.env, {
    BETTER_STACK_INGESTING_HOST: undefined,
    BETTER_STACK_SOURCE_TOKEN: undefined,
  });
  Reflect.deleteProperty(globalThis, '__betterStackSink');
  Reflect.deleteProperty(globalThis, '__logtapeConfigured');
});

afterEach(() => {
  Reflect.deleteProperty(globalThis, '__betterStackSink');
  Reflect.deleteProperty(globalThis, '__logtapeConfigured');
});

describe('logger Better Stack configuration', () => {
  it.each([
    { BETTER_STACK_SOURCE_TOKEN: 'token', BETTER_STACK_INGESTING_HOST: undefined },
    { BETTER_STACK_SOURCE_TOKEN: undefined, BETTER_STACK_INGESTING_HOST: 'logs.test' },
  ])('stays console-only unless both settings are present', async (settings) => {
    Object.assign(mocks.env, settings);
    const { flushLogs } = await import('./logger');

    expect(mocks.createBetterStackSink).not.toHaveBeenCalled();
    expect(mocks.configureSync).toHaveBeenCalledWith(
      expect.objectContaining({
        contextLocalStorage: expect.any(AsyncLocalStorage),
        loggers: expect.arrayContaining([
          expect.objectContaining({ category: ['app'], sinks: ['console'] }),
        ]),
      }),
    );
    await flushLogs();
    expect(mocks.betterStackSink.flush).not.toHaveBeenCalled();
  });

  it('configures and flushes the sink when both settings are present', async () => {
    Object.assign(mocks.env, {
      BETTER_STACK_INGESTING_HOST: 'logs.test',
      BETTER_STACK_SOURCE_TOKEN: 'source-token',
    });
    const { flushLogs } = await import('./logger');

    expect(mocks.createBetterStackSink).toHaveBeenCalledWith({
      endpoint: 'https://logs.test',
      token: 'source-token',
    });
    expect(mocks.configureSync).toHaveBeenCalledWith(
      expect.objectContaining({
        loggers: expect.arrayContaining([
          expect.objectContaining({
            category: ['app'],
            sinks: ['console', 'betterstack'],
          }),
        ]),
      }),
    );

    await flushLogs();

    expect(mocks.betterStackSink.flush).toHaveBeenCalledOnce();
  });
});
