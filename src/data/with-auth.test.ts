import { AsyncLocalStorage } from 'node:async_hooks';

import { configureSync, getLogger, resetSync } from '@logtape/logtape';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { withAuth } from './with-auth';

const sessionMock = vi.hoisted(() => vi.fn());
const contextRecords: Record<string, unknown>[] = [];

vi.mock('./session', () => ({ getSessionOrThrow: sessionMock }));

beforeEach(() => {
  sessionMock.mockReset().mockResolvedValue({ user: { id: 'user-1' } });
  contextRecords.length = 0;
  configureSync({
    reset: true,
    contextLocalStorage: new AsyncLocalStorage<Record<string, unknown>>(),
    sinks: {
      records: (record) => {
        contextRecords.push(record.properties);
      },
    },
    loggers: [
      { category: ['with-auth-test'], sinks: ['records'] },
      { category: ['logtape', 'meta'], lowestLevel: 'fatal', sinks: [] },
    ],
  });
});

afterEach(() => resetSync());

describe('withAuth', () => {
  it('binds the authenticated user ID while running the handler', async () => {
    const handler = vi.fn(
      async (input: { value: string }, context: { session: { user: { id: string } } }) => {
        await Promise.resolve();
        getLogger(['with-auth-test']).info('authenticated action');
        return `${input.value}:${context.session.user.id}`;
      },
    );

    await expect(withAuth(handler)({ value: 'result' })).resolves.toBe('result:user-1');
    expect(contextRecords[0]).toMatchObject({ userId: 'user-1' });
  });
});
