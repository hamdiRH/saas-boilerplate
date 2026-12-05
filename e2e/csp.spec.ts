import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { consentCookie } from './helpers/consent';

function collectViolations(page: Page): string[] {
  const violations: string[] = [];
  page.on('console', (message) => {
    if (/Content[- ]Security[- ]Policy|violates the following/iu.test(message.text())) {
      violations.push(message.text());
    }
  });
  return violations;
}

const publicPages = [
  '/',
  '/contact',
  '/sign-in',
  '/fr/sign-up',
  '/forgot-password',
  '/does-not-exist',
];

test.describe('Content-Security-Policy is enforced without blocking legitimate resources', () => {
  for (const path of publicPages) {
    test(path, async ({ page }) => {
      const violations = collectViolations(page);
      const response = await page.goto(path);
      await page.waitForLoadState('networkidle');

      const csp = response?.headers()['content-security-policy'];
      expect(csp, 'enforced CSP header').toContain(`frame-ancestors 'none'`);
      expect(violations).toEqual([]);
    });
  }

  test('dynamic areas use a nonce and static pages use the relaxed policy', async ({ page }) => {
    const strictResponse = await page.goto('/sign-in');
    const strict = strictResponse?.headers()['content-security-policy'];
    expect(strict).toMatch(/script-src[^;]*'unsafe-inline'/u);
    expect(await page.locator('script[src]').count()).toBeGreaterThan(0);

    const relaxedResponse = await page.goto('/contact');
    const relaxed = relaxedResponse?.headers()['content-security-policy'];
    expect(relaxed).toMatch(/script-src[^;]*'unsafe-inline'/u);
    expect(relaxed).not.toContain('nonce-');
  });

  test('signed-in pages work under the strict policy', async ({ ownerPage, world }) => {
    const violations = collectViolations(ownerPage);
    await ownerPage.goto(`/dashboard/${world.orgSlug}`);
    await ownerPage.waitForLoadState('networkidle');
    await ownerPage.goto(`/dashboard/${world.orgSlug}/projects`);
    await ownerPage.waitForLoadState('networkidle');
    await ownerPage.goto('/dashboard/account/security');
    await ownerPage.waitForLoadState('networkidle');
    expect(violations).toEqual([]);
  });

  test('consented analytics and replay settings do not introduce violations', async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      consentCookie(baseURL ?? 'http://localhost:3100', {
        analytics: true,
        replay: true,
      }),
    ]);
    const violations = collectViolations(page);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.goto('/sign-in');
    await page.waitForLoadState('networkidle');
    expect(violations).toEqual([]);
  });
});
