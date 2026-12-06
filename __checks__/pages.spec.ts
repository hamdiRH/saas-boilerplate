import { expect, test } from '@playwright/test';

const baseUrl = process.env.BASE_URL ?? 'http://localhost:3000';

test('the landing page renders', async ({ page }) => {
  const response = await page.goto(baseUrl);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('the sign-in page renders its form', async ({ page }) => {
  await page.goto(new URL('/sign-in', baseUrl).toString());
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
});
