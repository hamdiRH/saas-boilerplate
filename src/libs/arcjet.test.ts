import { beforeEach, describe, expect, it, vi } from 'vitest';

import { evaluate, protectRequest } from './arcjet';
import type { ProtectClient } from './arcjet';
import type { DecisionLike } from './arcjet-decision';

const mocks = vi.hoisted(() => ({
  arcjet: vi.fn(() => ({ protect: vi.fn() })),
  detectBot: vi.fn((options: Record<string, unknown>) => ({ rule: 'bot', ...options })),
  env: {
    ARCJET_KEY: undefined as string | undefined,
    ARCJET_MODE: undefined as string | undefined,
    NODE_ENV: 'test',
  },
  logError: vi.fn(),
  logWarning: vi.fn(),
  shield: vi.fn((options: Record<string, unknown>) => ({ rule: 'shield', ...options })),
}));

vi.mock('@arcjet/next', () => ({
  default: mocks.arcjet,
  detectBot: mocks.detectBot,
  shield: mocks.shield,
}));
vi.mock('@/libs/env', () => ({ Env: mocks.env }));
vi.mock('@/libs/logger', () => ({
  getLogger: () => ({ error: mocks.logError, warning: mocks.logWarning }),
}));

const request = new Request('http://localhost/api/auth/sign-in/email', { method: 'POST' });

const decision = (
  denied: boolean,
  over: Partial<DecisionLike['reason']> = {},
  results: DecisionLike['results'] = [],
): DecisionLike => ({
  isDenied: () => denied,
  reason: {
    isRateLimit: () => false,
    isBot: () => false,
    isShield: () => false,
    isEmail: () => false,
    ...over,
  },
  results,
});

const client = (result: DecisionLike | Error): ProtectClient => ({
  protect: vi.fn(() =>
    result instanceof Error ? Promise.reject(result) : Promise.resolve(result),
  ),
});

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(mocks.env, {
    ARCJET_KEY: undefined,
    ARCJET_MODE: undefined,
    NODE_ENV: 'test',
  });
});

describe('evaluate', () => {
  it('allows requests when no Arcjet client is configured', async () => {
    expect(await evaluate({}, { request, pathname: '/dashboard' })).toEqual({ allowed: true });
  });

  it('maps bot and rate-limit denials to their expected status codes', async () => {
    expect(
      await evaluate(
        { general: client(decision(true, { isBot: () => true })) },
        { request, pathname: '/' },
      ),
    ).toEqual({ allowed: false, reason: 'bot', status: 403 });

    expect(
      await evaluate(
        { general: client(decision(true, { isRateLimit: () => true })) },
        { request, pathname: '/api/auth/sign-in/email' },
      ),
    ).toEqual({ allowed: false, reason: 'rate_limit', status: 429 });
  });

  it('only applies the email client to email-bearing auth routes', async () => {
    const emailClient = client(decision(true, { isEmail: () => true }));

    await expect(
      evaluate(
        { general: client(decision(false)), email: emailClient },
        { request, pathname: '/api/auth/sign-up/email', email: 'user@example.com' },
      ),
    ).resolves.toEqual({ allowed: false, reason: 'email', status: 400 });
    expect(emailClient.protect).toHaveBeenCalledWith(request, {
      email: 'user@example.com',
      userEmail: 'user@example.com',
    });

    const emailClientForPage = client(decision(true, { isEmail: () => true }));
    await expect(
      evaluate(
        { general: client(decision(false)), email: emailClientForPage },
        { request, pathname: '/dashboard', email: 'user@example.com' },
      ),
    ).resolves.toEqual({ allowed: true });
    expect(emailClientForPage.protect).not.toHaveBeenCalled();
  });

  it('fails open and logs when Arcjet throws', async () => {
    const error = new Error('Arcjet unavailable');

    await expect(evaluate({ general: client(error) }, { request, pathname: '/' })).resolves.toEqual(
      { allowed: true },
    );
    expect(mocks.logError).toHaveBeenCalledWith('Arcjet failed — letting the request through', {
      error,
    });
  });

  it('logs DRY_RUN denials but allows the request', async () => {
    const dryRunDecision = decision(false, {}, [{ state: 'DRY_RUN', conclusion: 'DENY' }]);

    await expect(
      evaluate({ general: client(dryRunDecision) }, { request, pathname: '/' }),
    ).resolves.toEqual({ allowed: true });
    expect(mocks.logWarning).toHaveBeenCalledWith('Arcjet DRY_RUN would block {kind} {path}', {
      kind: 'page',
      path: '/',
    });
  });

  it('exports a no-key request path that allows traffic without a vendor call', async () => {
    await expect(protectRequest(request, { pathname: '/dashboard' })).resolves.toEqual({
      allowed: true,
    });
    expect(mocks.arcjet).not.toHaveBeenCalled();
  });
});

it.each([
  { configuredMode: undefined, nodeEnv: 'production', expected: 'LIVE' },
  { configuredMode: undefined, nodeEnv: 'development', expected: 'DRY_RUN' },
  { configuredMode: 'DRY_RUN', nodeEnv: 'production', expected: 'DRY_RUN' },
] as const)(
  'uses $expected when configured mode is $configuredMode',
  async ({ configuredMode, expected, nodeEnv }) => {
    Object.assign(mocks.env, {
      ARCJET_KEY: 'ajkey_test',
      ARCJET_MODE: configuredMode,
      NODE_ENV: nodeEnv,
    });
    vi.resetModules();

    await import('./arcjet');

    expect(mocks.arcjet).toHaveBeenCalledWith(
      expect.objectContaining({ characteristics: ['ip.src'], key: 'ajkey_test' }),
    );
    expect(mocks.shield).toHaveBeenCalledWith({ mode: expected });
    expect(mocks.detectBot).toHaveBeenCalledWith({
      allow: ['CATEGORY:SEARCH_ENGINE', 'CATEGORY:PREVIEW', 'CATEGORY:MONITOR'],
      mode: expected,
    });
  },
);
