import { expect } from '@playwright/test';
import type { Page, Response } from '@playwright/test';

export async function signInViaUi(page: Page, email: string, password: string) {
  await page.waitForLoadState('networkidle');
  const emailField = page.getByRole('textbox', { name: 'Email', exact: true });
  const passwordField = page.getByRole('textbox', { name: 'Password', exact: true });
  await emailField.fill(email);
  await expect(emailField).toHaveValue(email);
  await passwordField.fill(password);
  await expect(passwordField).toHaveValue(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

export async function signInAndGetOrgSlug(page: Page, email: string, password: string) {
  await page.goto('/sign-in');
  await signInViaUi(page, email, password);
  await page.waitForURL(/\/dashboard\/[^/]+$/u);

  const segments = new URL(page.url()).pathname.split('/').filter(Boolean);
  const dashboardIndex = segments.indexOf('dashboard');
  const orgSlug = segments[dashboardIndex + 1];
  if (!orgSlug) {
    throw new Error('The signed-in user should have a personal organization');
  }
  return orgSlug;
}

export async function signOutViaUi(page: Page) {
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await page.waitForURL('/');
}

export async function expectNotFound(page: Page, response: Response | null) {
  const status = response?.status();
  if (status === 200) {
    // Cache Components can stream the not-found UI after the initial 200 response.
    // The segment metadata ("noindex, nofollow") and Next's not-found tag ("noindex") can both be
    // present once the not-found UI streams in, so assert on every robots tag, not on a single one.
    await expect
      .poll(async () => {
        const contents = await page
          .locator('head meta[name="robots"]')
          .evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content') ?? ''));
        return contents.length > 0 && contents.every((content) => content.includes('noindex'));
      })
      .toBe(true);
  } else {
    expect(status).toBe(404);
  }
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
}
