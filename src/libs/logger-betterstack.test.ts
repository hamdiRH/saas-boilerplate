import type { LogRecord } from '@logtape/logtape';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createBetterStackSink } from './logger-betterstack';

const { logError, logWarning } = vi.hoisted(() => ({
  logError: vi.fn(),
  logWarning: vi.fn(),
}));

vi.mock('@logtape/logtape', () => ({
  getLogger: () => ({ error: logError, warning: logWarning }),
}));

function createRecord(
  message: readonly unknown[],
  properties: Record<string, unknown> = {},
): LogRecord {
  return {
    level: 'info',
    category: ['app', 'auth'],
    message,
    rawMessage: 'test message',
    timestamp: 1_700_000_000_000,
    properties,
  };
}

function successfulFetch() {
  return vi.fn((_input: RequestInfo | URL, _init?: RequestInit) =>
    Promise.resolve(new Response('', { status: 202 })),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readBatch(body: BodyInit | null | undefined): Record<string, unknown>[] {
  if (typeof body !== 'string') {
    throw new TypeError('Expected the Better Stack request body to be JSON.');
  }
  const parsed: unknown = JSON.parse(body);
  if (!Array.isArray(parsed) || !parsed.every(isRecord)) {
    throw new TypeError('Expected the Better Stack request body to contain log records.');
  }
  return parsed;
}

function deferred<T>() {
  return Promise.withResolvers<T>();
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createBetterStackSink', () => {
  it('sends a redacted JSON batch with a bearer token and canonical log fields', async () => {
    const fetchMock = successfulFetch();
    const sink = createBetterStackSink({
      endpoint: 'https://logs.test',
      token: 'source-token',
      fetchImpl: fetchMock,
    });

    sink(
      createRecord(['one'], {
        requestId: 'r1',
        password: 'secret',
        level: 'override',
        message: 'override',
      }),
    );
    sink(createRecord(['two']));
    await sink.flush();

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, request] = fetchMock.mock.calls[0] ?? [];
    if (url === undefined) {
      throw new Error('Expected the sink to send a request.');
    }
    if (!request) {
      throw new Error('Expected a Better Stack request configuration.');
    }

    expect(String(url)).toBe('https://logs.test/');
    expect(new Headers(request.headers).get('authorization')).toBe('Bearer source-token');
    expect(readBatch(request.body)).toEqual([
      expect.objectContaining({
        message: 'one',
        requestId: 'r1',
        password: '[REDACTED]',
        category: 'app.auth',
        level: 'info',
      }),
      expect.objectContaining({ message: 'two' }),
    ]);
  });

  it('flushes immediately when a batch reaches its configured size', async () => {
    const fetchMock = successfulFetch();
    const sink = createBetterStackSink({
      endpoint: 'https://logs.test',
      token: 'token',
      fetchImpl: fetchMock,
      maxBatch: 2,
    });

    sink(createRecord(['one']));
    sink(createRecord(['two']));

    expect(fetchMock).toHaveBeenCalledOnce();
    await sink.flush();
  });

  it('retries transient service failures and resolves after delivery succeeds', async () => {
    vi.useFakeTimers();
    const fetchMock = successfulFetch();
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    fetchMock.mockResolvedValueOnce(new Response('', { status: 503 }));
    const sink = createBetterStackSink({
      endpoint: 'https://logs.test',
      token: 'token',
      fetchImpl: fetchMock,
      retries: 2,
    });
    sink(createRecord(['retry']));
    const flushing = sink.flush();

    await Promise.resolve();
    await vi.advanceTimersByTimeAsync(300);
    await expect(flushing).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(logError).not.toHaveBeenCalled();
  });

  it('does not retry permanent client errors and reports them without payload data', async () => {
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) =>
      Promise.resolve(new Response('Unauthorized', { status: 403 })),
    );
    const sink = createBetterStackSink({
      endpoint: 'https://logs.test',
      token: 'secret-token',
      fetchImpl: fetchMock,
    });

    sink(createRecord(['not for the diagnostic']));
    await expect(sink.flush()).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(logError).toHaveBeenCalledWith('Better Stack log batch delivery failed', {
      attempts: 1,
      status: 403,
    });
    expect(JSON.stringify(logError.mock.calls)).not.toContain('secret-token');
    expect(JSON.stringify(logError.mock.calls)).not.toContain('not for the diagnostic');
  });

  it('bounds the queue by dropping oldest records and reports the dropped count', async () => {
    const fetchMock = successfulFetch();
    const sink = createBetterStackSink({
      endpoint: 'https://logs.test',
      token: 'token',
      fetchImpl: fetchMock,
      maxQueue: 3,
      maxBatch: 100,
      flushIntervalMs: 60_000,
    });

    for (let index = 1; index <= 5; index += 1) {
      sink(createRecord([`message-${index}`]));
    }
    await sink.flush();

    const request = fetchMock.mock.calls[0]?.[1];
    expect(request).toBeDefined();
    expect(readBatch(request?.body).map((entry) => entry.message)).toEqual([
      'message-3',
      'message-4',
      'message-5',
    ]);
    expect(logWarning).toHaveBeenCalledWith(
      'Better Stack log queue overflow; oldest records were dropped',
      { count: 2 },
    );
  });

  it('serializes sends while a previous batch is still in flight', async () => {
    const pendingResponses: ReturnType<typeof deferred<Response>>[] = [];
    let activeRequests = 0;
    let maximumActiveRequests = 0;
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => {
      activeRequests += 1;
      maximumActiveRequests = Math.max(maximumActiveRequests, activeRequests);
      const response = deferred<Response>();
      pendingResponses.push(response);
      return response.promise.finally(() => {
        activeRequests -= 1;
      });
    });
    const sink = createBetterStackSink({
      endpoint: 'https://logs.test',
      token: 'token',
      fetchImpl: fetchMock,
      maxBatch: 1,
    });

    sink(createRecord(['first']));
    sink(createRecord(['second']));
    expect(fetchMock).toHaveBeenCalledOnce();

    const [firstResponse] = pendingResponses;
    if (!firstResponse) {
      throw new Error('Expected the first request to be pending.');
    }
    firstResponse.resolve(new Response('', { status: 202 }));
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    const [, secondResponse] = pendingResponses;
    if (!secondResponse) {
      throw new Error('Expected the second request to be pending.');
    }
    secondResponse.resolve(new Response('', { status: 202 }));
    await sink.flush();

    expect(maximumActiveRequests).toBe(1);
  });

  it('redacts sensitive values in interpolated message objects before delivery', async () => {
    const fetchMock = successfulFetch();
    const sink = createBetterStackSink({
      endpoint: 'https://logs.test',
      token: 'token',
      fetchImpl: fetchMock,
    });

    sink(createRecord(['login ', { password: 'hunter2' }], { userId: 'u1' }));
    await sink.flush();

    const request = fetchMock.mock.calls[0]?.[1];
    expect(request).toBeDefined();
    const serialized = JSON.stringify(readBatch(request?.body));
    expect(serialized).not.toContain('hunter2');
    expect(serialized).toContain('[REDACTED]');
    expect(serialized).toContain('u1');
  });

  it('rejects non-HTTPS endpoints', () => {
    expect(() => createBetterStackSink({ endpoint: 'http://logs.test', token: 'token' })).toThrow(
      'Better Stack endpoint must use HTTPS.',
    );
  });
});
