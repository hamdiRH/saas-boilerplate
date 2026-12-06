import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const PUBLIC_PAGES = [
  '/',
  '/pricing',
  '/about',
  '/contact',
  '/terms',
  '/sign-in',
  '/sign-up',
  '/forgot-password',
];

async function blockingViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();

  for (const violation of violations.filter(
    (item) => item.impact !== 'serious' && item.impact !== 'critical',
  )) {
    test.info().annotations.push({
      type: 'a11y-advisory',
      description: `${violation.id}: ${violation.help}`,
    });
  }

  return violations
    .filter((item) => item.impact === 'serious' || item.impact === 'critical')
    .map(
      (violation) =>
        `${violation.impact} · ${violation.id}: ${violation.help}\n    ${violation.nodes
          .slice(0, 3)
          .map(
            (node) =>
              `${node.target.join(' ')}: ${node.failureSummary?.replaceAll('\n', ' ').slice(0, 240) ?? ''}`,
          )
          .join('\n    ')}`,
    );
}

async function checkPage(page: Page, path: string, scheme: 'light' | 'dark') {
  await page.goto(path);
  await page.waitForFunction(
    (isDark) => document.documentElement.classList.contains('dark') === isDark,
    scheme === 'dark',
  );
  // While Suspense streams, the resolved layout can sit in a hidden container next to the fallback,
  // so wait until exactly one main landmark remains before scanning.
  await expect(page.locator('main#main')).toHaveCount(1);
  await expect(page.locator('main#main')).toBeVisible();
  expect(await blockingViolations(page), path).toEqual([]);
}

for (const prefix of ['', '/fr']) {
  for (const scheme of ['light', 'dark'] as const) {
    test.describe(`public pages · ${prefix || 'en'} · ${scheme}`, () => {
      test.use({ colorScheme: scheme });

      for (const path of PUBLIC_PAGES) {
        test(path, async ({ page }) => {
          await checkPage(page, `${prefix}${path}`, scheme);
        });
      }
    });
  }
}

test.describe('signed-in pages', () => {
  for (const scheme of ['light', 'dark'] as const) {
    for (const path of ['', '/projects', '/members', '/settings']) {
      test(`organization ${path || 'dashboard'} · ${scheme}`, async ({ ownerPage, world }) => {
        await ownerPage.emulateMedia({ colorScheme: scheme });
        await checkPage(ownerPage, `/dashboard/${world.orgSlug}${path}`, scheme);
      });
    }

    for (const path of ['/dashboard/account/profile', '/dashboard/account/security']) {
      test(`${path} · ${scheme}`, async ({ ownerPage }) => {
        await ownerPage.emulateMedia({ colorScheme: scheme });
        await checkPage(ownerPage, path, scheme);
      });
    }

    test(`admin users · ${scheme}`, async ({ platformAdminPage }) => {
      await platformAdminPage.emulateMedia({ colorScheme: scheme });
      await checkPage(platformAdminPage, '/admin/users', scheme);
    });
  }
});

test.describe('interactive states', () => {
  test('the consent banner and its settings dialog are accessible and keyboard-operable', async ({
    page,
    context,
  }) => {
    await context.clearCookies();
    await page.goto('/');
    expect(await blockingViolations(page)).toEqual([]);

    const customize = page.getByRole('button', { name: 'Customize' });
    await customize.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await blockingViolations(page)).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(customize).toBeFocused();
  });

  test('the skip link is the first tab stop and jumps to the main content', async ({ page }) => {
    await page.goto('/pricing');
    await page.keyboard.press('Tab');

    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();

    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/u);
  });

  test('form errors move focus to the first invalid field and are exposed to assistive technology', async ({
    page,
  }) => {
    await page.goto('/sign-in');
    await page.getByRole('button', { exact: true, name: 'Sign in' }).click();

    const email = page.getByLabel('Email', { exact: true });
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toHaveAttribute('aria-describedby', /.+/u);
  });
});
