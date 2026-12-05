import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

interface StructuredData {
  '@type': string;
}

function attr(page: Page, selector: string, name: string) {
  return page.locator(selector).first().getAttribute(name);
}

for (const { path, locale } of [
  { path: '/pricing', locale: 'en' },
  { path: '/fr/pricing', locale: 'fr' },
]) {
  test(`${path}: localized metadata and social tags`, async ({ page, baseURL }) => {
    if (!baseURL) {
      throw new TypeError('Playwright baseURL must be configured');
    }

    await page.goto(path);

    await expect(page).toHaveTitle(/Pricing|Tarifs/u);
    expect(await attr(page, 'meta[name="description"]', 'content')).toBeTruthy();
    expect(await attr(page, 'link[rel="canonical"]', 'href')).toBe(`${baseURL}${path}`);
    expect(await attr(page, 'meta[property="og:locale"]', 'content')).toBe(
      locale === 'fr' ? 'fr_FR' : 'en_US',
    );
    const imagePath = locale === 'fr' ? '/fr' : '';
    expect(await attr(page, 'meta[property="og:image"]', 'content')).toBe(
      `${baseURL}${imagePath}/opengraph-image`,
    );
    expect(await attr(page, 'meta[name="twitter:image"]', 'content')).toBe(
      `${baseURL}${imagePath}/twitter-image`,
    );

    const alternates = await page
      .locator('link[rel="alternate"][hreflang]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('hreflang')));
    expect(alternates.toSorted()).toEqual(['en', 'fr', 'x-default']);
    expect(await attr(page, 'meta[name="robots"]', 'content')).toContain('index, follow');
  });
}

test('the home page carries valid JSON-LD', async ({ page }) => {
  await page.goto('/');
  const blocks = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) =>
      nodes.map((node) => JSON.parse(node.textContent ?? 'null') as StructuredData),
    );

  expect(blocks.map((block) => block['@type']).toSorted()).toEqual([
    'FAQPage',
    'Organization',
    'SoftwareApplication',
    'WebSite',
  ]);
});

test('localized social images render', async ({ request }) => {
  const responses = await Promise.all(
    ['/opengraph-image', '/fr/opengraph-image', '/twitter-image', '/fr/twitter-image'].map(
      (imagePath) => request.get(imagePath),
    ),
  );
  expect(responses.map((response) => response.status())).toEqual([200, 200, 200, 200]);
  expect(responses.map((response) => response.headers()['content-type'])).toEqual([
    'image/png',
    'image/png',
    'image/png',
    'image/png',
  ]);
});

test('robots and sitemap expose only indexable public pages', async ({ request, baseURL }) => {
  if (!baseURL) {
    throw new TypeError('Playwright baseURL must be configured');
  }

  const robotsResponse = await request.get('/robots.txt');
  const robots = await robotsResponse.text();
  expect(robots).toMatch(/Disallow: \/dashboard/u);
  expect(robots).toMatch(/Disallow: \/fr\/admin/u);
  expect(robots).toContain(`Sitemap: ${baseURL}/sitemap.xml`);

  const sitemapResponse = await request.get('/sitemap.xml');
  const sitemap = await sitemapResponse.text();
  expect(sitemap).toContain(`${baseURL}/pricing`);
  expect(sitemap).toContain(`${baseURL}/fr/pricing`);
  expect(sitemap).not.toMatch(/dashboard|admin|sign-in/u);
  expect(sitemap).not.toMatch(/terms|privacy|cookies/u);
});

test('private areas are noindex', async ({ ownerPage, world }) => {
  await ownerPage.goto(`/dashboard/${world.orgSlug}`);
  expect(await attr(ownerPage, 'meta[name="robots"]', 'content')).toContain('noindex');
});
