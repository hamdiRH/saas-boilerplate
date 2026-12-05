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
  slidingWindow: vi.fn((options: Record<string, unknown>) => ({
    rule: 'slidingWindow',
    ...options,
  })),
  validateEmail: vi.fn((options: Record<string, unknown>) => ({
    rule: 'validateEmail',
    ...options,
  })),
}));

vi.mock('@arcjet/next', () => ({
  default: mocks.arcjet,
  detectBot: mocks.detectBot,
  shield: mocks.shield,
  slidingWindow: mocks.slidingWindow,
  validateEmail: mocks.validateEmail,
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
  mocks.arcjet.mockImplementation(() => ({ protect: vi.fn() }));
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

  it('uses the auth profile only for auth APIs, leaving pages without the auth rate limit', async () => {
    const general = client(decision(false));
    const auth = client(decision(true, { isRateLimit: () => true }));

    await expect(
      evaluate({ general, auth }, { request, pathname: '/api/auth/get-session' }),
    ).resolves.toEqual({ allowed: false, reason: 'rate_limit', status: 429 });
    expect(general.protect).not.toHaveBeenCalled();
    expect(auth.protect).toHaveBeenCalledWith(request);

    await expect(evaluate({ general, auth }, { request, pathname: '/dashboard' })).resolves.toEqual(
      { allowed: true },
    );
    expect(general.protect).toHaveBeenCalledWith(request);
    expect(auth.protect).toHaveBeenCalledTimes(1);
  });

  it('uses the contact profile only for contact submissions', async () => {
    const general = client(decision(false));
    const contact = client(decision(true, { isRateLimit: () => true }));
    const auth = client(decision(false));

    await expect(
      evaluate(
        { general, auth, contact },
        {
          request: new Request('http://localhost/contact', { method: 'POST' }),
          pathname: '/contact',
        },
        'contact',
      ),
    ).resolves.toEqual({ allowed: false, reason: 'rate_limit', status: 429 });
    expect(contact.protect).toHaveBeenCalledTimes(1);
    expect(general.protect).not.toHaveBeenCalled();
    expect(auth.protect).not.toHaveBeenCalled();

    await evaluate({ general, auth, contact }, { request, pathname: '/api/auth/get-session' });
    expect(auth.protect).toHaveBeenCalledTimes(1);
    expect(contact.protect).toHaveBeenCalledTimes(1);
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

  it('reads and forwards an email only for supported auth routes', async () => {
    Object.assign(mocks.env, { ARCJET_KEY: 'ajkey_test' });
    const calls: { request: Request; options?: unknown }[] = [];
    const recordProtection = (incomingRequest: Request, options?: unknown) => {
      calls.push({ request: incomingRequest, options });
      return Promise.resolve(decision(false));
    };
    mocks.arcjet.mockImplementation(() => ({ protect: vi.fn(recordProtection) }));
    vi.resetModules();

    const { protectRequest: protectConfiguredRequest } = await import('./arcjet');
    const signupRequest = new Request('http://localhost/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: ' Ada@Example.COM ' }),
    });

    await expect(
      protectConfiguredRequest(signupRequest, { pathname: '/api/auth/sign-up/email' }),
    ).resolves.toEqual({ allowed: true });

    expect(mocks.arcjet).toHaveBeenCalledTimes(4);
    expect(calls).toEqual([
      { request: signupRequest, options: undefined },
      {
        request: signupRequest,
        options: { email: 'ada@example.com', userEmail: 'ada@example.com' },
      },
    ]);
    expect(signupRequest.bodyUsed).toBe(false);
  });

  it('does not read the email body when the auth profile denies the request', async () => {
    Object.assign(mocks.env, { ARCJET_KEY: 'ajkey_test' });
    const authProtect = vi.fn(() => Promise.resolve(decision(true, { isRateLimit: () => true })));
    const emailProtect = vi.fn();
    mocks.arcjet
      .mockImplementationOnce(() => ({ protect: vi.fn() }))
      .mockImplementationOnce(() => ({ protect: authProtect }))
      .mockImplementationOnce(() => ({ protect: emailProtect }));
    vi.resetModules();

    const { protectRequest: protectConfiguredRequest } = await import('./arcjet');
    const signupRequest = new Request('http://localhost/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    });

    await expect(
      protectConfiguredRequest(signupRequest, { pathname: '/api/auth/sign-up/email' }),
    ).resolves.toEqual({ allowed: false, reason: 'rate_limit', status: 429 });

    expect(authProtect).toHaveBeenCalledWith(signupRequest);
    expect(emailProtect).not.toHaveBeenCalled();
    expect(signupRequest.bodyUsed).toBe(false);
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

    expect(mocks.arcjet).toHaveBeenCalledTimes(4);
    expect(mocks.arcjet).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        characteristics: ['ip.src'],
        key: 'ajkey_test',
        rules: expect.arrayContaining([
          expect.objectContaining({ mode: expected, rule: 'shield' }),
          expect.objectContaining({ mode: expected, rule: 'bot' }),
        ]),
      }),
    );
    expect(mocks.arcjet).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        characteristics: ['ip.src'],
        key: 'ajkey_test',
        rules: expect.arrayContaining([
          expect.objectContaining({ interval: '1m', max: 60, rule: 'slidingWindow' }),
        ]),
      }),
    );
    expect(mocks.arcjet).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        characteristics: ['ip.src'],
        key: 'ajkey_test',
        rules: expect.arrayContaining([
          expect.objectContaining({ mode: expected, rule: 'shield' }),
          expect.objectContaining({ mode: expected, rule: 'bot' }),
          expect.objectContaining({ interval: '1h', max: 5, rule: 'slidingWindow' }),
        ]),
      }),
    );
    expect(mocks.arcjet).toHaveBeenNthCalledWith(
      4,
      expect.objectContaining({
        characteristics: ['userEmail'],
        key: 'ajkey_test',
        rules: expect.arrayContaining([
          expect.objectContaining({ deny: ['DISPOSABLE', 'INVALID', 'NO_MX_RECORDS'] }),
          expect.objectContaining({ interval: '1h', max: 5, rule: 'slidingWindow' }),
        ]),
      }),
    );
    expect(mocks.shield).toHaveBeenCalledTimes(3);
    expect(mocks.shield).toHaveBeenCalledWith({ mode: expected });
    expect(mocks.validateEmail).toHaveBeenCalledWith({
      deny: ['DISPOSABLE', 'INVALID', 'NO_MX_RECORDS'],
      mode: expected,
    });
    expect(mocks.detectBot).toHaveBeenCalledWith({
      allow: ['CATEGORY:SEARCH_ENGINE', 'CATEGORY:PREVIEW', 'CATEGORY:MONITOR'],
      mode: expected,
    });
    expect(mocks.slidingWindow).toHaveBeenNthCalledWith(1, {
      interval: '1m',
      max: 60,
      mode: expected,
    });
    expect(mocks.slidingWindow).toHaveBeenNthCalledWith(2, {
      interval: '1h',
      max: 5,
      mode: expected,
    });
  },
);
