import { isRtlE2e } from './env';
import { expect, test } from './fixtures';

test.skip(!isRtlE2e, 'Runs with E2E_RTL=1 (pnpm e2e:rtl); direction is fixed at build time');

const PAGES = ['/', '/pricing', '/about', '/contact', '/sign-in', '/sign-up', '/terms'];

for (const path of PAGES) {
  for (const width of [1280, 360]) {
    test(`${path} @${width}px has RTL direction and no horizontal overflow`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, 'horizontal scroll bar').toBeLessThanOrEqual(1);
    });
  }
}

test('the header is mirrored with the brand to the right of navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  const header = page.getByRole('banner');
  const brand = await header.getByRole('link').first().boundingBox();
  const pricing = await header.getByRole('link', { name: 'Pricing' }).boundingBox();
  if (!brand || !pricing) {
    throw new Error('Expected the brand and pricing links to be visible in the header');
  }
  expect(brand.x).toBeGreaterThan(pricing.x);
});

for (const path of ['', '/projects', '/members']) {
  test(`signed-in ${path || 'dashboard'} page has no horizontal overflow`, async ({
    ownerPage,
    world,
  }) => {
    await ownerPage.goto(`/dashboard/${world.orgSlug}${path}`);
    await expect(ownerPage.locator('main#main')).toBeVisible();

    const overflow = await ownerPage.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(1);
  });
}
