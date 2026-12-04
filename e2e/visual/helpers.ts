import type { Page } from '@playwright/test';

/** Wait until fonts and network activity have settled before a screenshot. */
export async function settle(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

/** Elements whose contents legitimately vary between runs. */
export const masks = (page: Page) => [page.locator('[data-visual-mask]')];
