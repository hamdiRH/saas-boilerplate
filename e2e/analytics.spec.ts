import { expect, test } from './fixtures';
import { consentCookie } from './helpers/consent';

const isAnalytics = (url: string) => {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname;
    return (
      parsed.pathname.startsWith('/ingest') ||
      host === 'posthog.com' ||
      host.endsWith('.posthog.com')
    );
  } catch {
    return false;
  }
};

test('before consent no analytics request is made', async ({ page, context }) => {
  await context.clearCookies();
  const seen: string[] = [];
  page.on('request', (request) => {
    if (isAnalytics(request.url())) {
      seen.push(request.url());
    }
  });

  await page.goto('/');
  await page.goto('/contact');
  await page.waitForLoadState('networkidle');
  expect(seen).toEqual([]);
});

test('rejecting keeps analytics off', async ({ page, context }) => {
  await context.clearCookies();
  const seen: string[] = [];
  page.on('request', (request) => {
    if (isAnalytics(request.url())) {
      seen.push(request.url());
    }
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Reject non-essential' }).click();
  await page.goto('/contact');
  await page.waitForLoadState('networkidle');
  expect(seen).toEqual([]);
});

test('accepting starts analytics through the first-party path', async ({ page, context }) => {
  await context.clearCookies();
  const ingest = page.waitForRequest((request) => request.url().includes('/ingest'), {
    timeout: 15_000,
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Accept all' }).click();

  const request = await ingest;
  expect(new URL(request.url()).pathname.startsWith('/ingest')).toBe(true);
});

test('withdrawal stops captures after stored consent', async ({ page, context, baseURL }) => {
  await page.route('https://*.ingest.sentry.io/**', (route) =>
    route.fulfill({ status: 200, body: '' }),
  );
  await context.addCookies([
    consentCookie(baseURL ?? 'http://localhost:3100', {
      analytics: true,
      replay: false,
    }),
  ]);
  await page.goto('/');
  await page.waitForRequest((request) => request.url().includes('/ingest'), { timeout: 15_000 });

  await page.getByRole('button', { name: 'Cookie settings' }).click();
  await page.getByRole('checkbox', { name: 'Analytics', exact: true }).click();
  await page.getByRole('button', { name: 'Save choices' }).click();

  const afterWithdrawal: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/ingest/e')) {
      afterWithdrawal.push(request.url());
    }
  });
  await page.goto('/contact');
  await page.waitForLoadState('networkidle');
  expect(afterWithdrawal).toEqual([]);
});
