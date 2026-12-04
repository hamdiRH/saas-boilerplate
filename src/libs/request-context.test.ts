import { AsyncLocalStorage } from 'node:async_hooks';

import { configureSync, getLogger, resetSync } from '@logtape/logtape';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { bindContext, currentRequestId, withRequestContext } from './request-context';

const { headersMock, setRequestTag } = vi.hoisted(() => ({
  headersMock: vi.fn(),
  setRequestTag: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ headers: headersMock }));
vi.mock('./sentry', () => ({ setRequestTag }));

afterEach(() => {
  resetSync();
  vi.clearAllMocks();
});

describe('request context', () => {
  it('propagates request, user, and organization context through async work', async () => {
    const records: Record<string, unknown>[] = [];
    headersMock.mockResolvedValue(new Headers({ 'x-request-id': 'trace-12345678' }));

    configureSync({
      reset: true,
      contextLocalStorage: new AsyncLocalStorage<Record<string, unknown>>(),
      sinks: {
        records: (record) => {
          records.push(record.properties);
        },
      },
      loggers: [
        { category: ['context-test'], sinks: ['records'] },
        { category: ['logtape', 'meta'], lowestLevel: 'fatal', sinks: [] },
      ],
    });

    await withRequestContext({ userId: 'user-1' }, async (requestId) => {
      expect(requestId).toBe('trace-12345678');
      await bindContext({ orgId: 'org-1' }, async () => {
        await Promise.resolve();
        getLogger(['context-test']).info('inside request');
      });
    });
    getLogger(['context-test']).info('outside request');

    expect(setRequestTag).toHaveBeenCalledWith('trace-12345678');
    expect(records[0]).toMatchObject({
      requestId: 'trace-12345678',
      userId: 'user-1',
      orgId: 'org-1',
    });
    expect(records[1]).not.toHaveProperty('requestId');
  });

  it('generates a request ID when Next reports there is no request scope', async () => {
    headersMock.mockRejectedValueOnce(new Error('`headers` was called outside a request scope.'));

    await expect(currentRequestId()).resolves.toMatch(/^[A-Za-z0-9._-]{8,64}$/u);
  });

  it('does not hide unrelated errors while reading request headers', async () => {
    const error = new Error('headers unavailable');
    headersMock.mockRejectedValueOnce(error);

    await expect(currentRequestId()).rejects.toBe(error);
  });
});
