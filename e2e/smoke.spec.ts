import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

interface StructuredData {
  '@type': string;
  mainEntity?: { name: string }[];
}

async function readStructuredData(page: Page): Promise<StructuredData[]> {
  const scripts = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((elements) => elements.map((element) => element.textContent ?? ''));

  return scripts.map((script) => JSON.parse(script) as StructuredData);
}

test('home page renders', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Nexora/u);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Ship your SaaS in days, not months',
  );
});

test('marketing pages render safe, localized structured data', async ({ page }) => {
  const cspErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && /content security policy/iu.test(message.text())) {
      cspErrors.push(message.text());
    }
  });

  await page.goto('/');
  const englishSchemas = await readStructuredData(page);
  const englishFaq = englishSchemas.find((schema) => schema['@type'] === 'FAQPage');
  expect(englishSchemas.map((schema) => schema['@type'])).toEqual([
    'Organization',
    'WebSite',
    'SoftwareApplication',
    'FAQPage',
  ]);
  expect(englishFaq?.mainEntity?.[0]?.name).toBe('Is Nexora really free?');
  await expect(page.locator('summary').first()).toContainText('Is Nexora really free?');

  await page.goto('/fr');
  const frenchSchemas = await readStructuredData(page);
  const frenchFaq = frenchSchemas.find((schema) => schema['@type'] === 'FAQPage');
  expect(frenchFaq?.mainEntity?.[0]?.name).toBe('Nexora est-il vraiment gratuit ?');
  await expect(page.locator('summary').first()).toContainText('Nexora est-il vraiment gratuit ?');

  expect(cspErrors).toEqual([]);
});

test('pricing and about pages render breadcrumb structured data', async ({ page }) => {
  await page.goto('/pricing');
  const pricingSchemas = await readStructuredData(page);
  expect(pricingSchemas.map((schema) => schema['@type'])).toContain('BreadcrumbList');

  await page.goto('/about');
  const aboutSchemas = await readStructuredData(page);
  expect(aboutSchemas.map((schema) => schema['@type'])).toContain('BreadcrumbList');
});

test('language switcher moves to French and keeps the page', async ({ page }) => {
  await page.goto('/contact');
  await page.getByRole('link', { name: 'Français' }).click();

  await expect(page).toHaveURL(/\/fr\/contact$/u);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nous contacter');
});

test('theme choice persists across reloads', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle theme' }).click();
  await page.getByRole('menuitem', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/u);

  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/u);
});

test('unknown routes show a localized 404', async ({ page }) => {
  const response = await page.goto('/does-not-exist');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();

  await page.goto('/fr/nimporte-quoi');
  await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible();
});

test('contact form validates input', async ({ page }) => {
  await page.goto('/contact');
  await page.getByRole('button', { name: 'Send message' }).click();

  await expect(page.getByText('Name must be at least 2 characters')).toBeVisible();
  await expect(page.getByText('Enter a valid email address')).toBeVisible();
});
