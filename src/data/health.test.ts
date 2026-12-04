import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkDatabase } from './health';

const mocks = vi.hoisted(() => ({
  execute: vi.fn(),
  logError: vi.fn(),
}));

vi.mock('@/db/client', () => ({ db: { execute: mocks.execute } }));
vi.mock('@/libs/logger', () => ({ getLogger: () => ({ error: mocks.logError }) }));

beforeEach(() => {
  mocks.execute.mockReset();
  mocks.logError.mockReset();
  vi.useRealTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('checkDatabase', () => {
  it('returns ok when the query succeeds and clears its timeout', async () => {
    vi.useFakeTimers();
    mocks.execute.mockResolvedValue([]);

    await expect(checkDatabase()).resolves.toBe('ok');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('returns fail and logs when the query throws', async () => {
    const error = new Error('connection refused');
    mocks.execute.mockRejectedValue(error);

    await expect(checkDatabase()).resolves.toBe('fail');
    expect(mocks.logError).toHaveBeenCalledWith(error, {
      operation: 'health-check-database',
    });
  });

  it('returns fail when the query exceeds its timeout', async () => {
    vi.useFakeTimers();
    mocks.execute.mockReturnValue(Promise.withResolvers().promise);
    const result = checkDatabase(1000);

    await vi.advanceTimersByTimeAsync(1000);
    await expect(result).resolves.toBe('fail');
    expect(mocks.logError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Database health check timed out' }),
      { operation: 'health-check-database' },
    );
  });
});
