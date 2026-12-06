import { expect, test } from '@playwright/test';

test('health endpoint reports database readiness without caching or user-agent restrictions', async ({
  request,
}) => {
  const response = await request.get('/api/health', {
    headers: { 'user-agent': 'HealthCheck/1.0' },
  });

  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toBe('no-store');
  await expect(response.json()).resolves.toMatchObject({
    status: 'ok',
    version: expect.any(String),
    db: 'ok',
    time: expect.any(String),
  });
});
