import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GET } from './route';

const mocks = vi.hoisted(() => ({
  checkDatabase: vi.fn(),
  connection: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/data/health', () => ({ checkDatabase: mocks.checkDatabase }));
vi.mock('next/server', () => ({ connection: mocks.connection }));

beforeEach(() => {
  mocks.checkDatabase.mockReset();
  mocks.connection.mockClear();
  mocks.connection.mockResolvedValue(undefined);
});

describe('GET /api/health', () => {
  it('returns an uncached 200 response when the database is healthy', async () => {
    mocks.checkDatabase.mockResolvedValue('ok');

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(mocks.connection).toHaveBeenCalledOnce();
    expect(mocks.checkDatabase).toHaveBeenCalledOnce();
    await expect(response.json()).resolves.toEqual({
      status: 'ok',
      version: expect.any(String),
      db: 'ok',
      time: expect.any(String),
    });
  });

  it('returns a minimal 503 response when the database is unavailable', async () => {
    mocks.checkDatabase.mockResolvedValue('fail');

    const response = await GET();

    expect(response.status).toBe(503);
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expect(response.json()).resolves.toEqual({
      status: 'error',
      version: expect.any(String),
      db: 'fail',
      time: expect.any(String),
    });
  });
});
