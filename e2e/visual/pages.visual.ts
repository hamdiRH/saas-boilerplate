import { expect, test } from '../fixtures';
import { masks, settle } from './helpers';

const LOCALES = ['en', 'fr'] as const;
const SCHEMES = ['light', 'dark'] as const;
const prefix = (locale: (typeof LOCALES)[number]) => (locale === 'en' ? '' : `/${locale}`);

const PUBLIC_PAGES = [
  { name: 'home', path: '/' },
  { name: 'sign-in', path: '/sign-in' },
  { name: 'sign-up', path: '/sign-up' },
  { name: 'forgot-password', path: '/forgot-password' },
  { name: 'contact', path: '/contact' },
  { name: 'not-found', path: '/does-not-exist' },
] as const;

for (const locale of LOCALES) {
  for (const scheme of SCHEMES) {
    test.describe(`public · ${locale} · ${scheme}`, () => {
      test.use({ colorScheme: scheme });

      for (const entry of PUBLIC_PAGES) {
        test(entry.name, async ({ page }) => {
          await page.goto(`${prefix(locale)}${entry.path}`);
          await settle(page);
          await expect(page).toHaveScreenshot(`${entry.name}-${locale}-${scheme}.png`, {
            fullPage: true,
            mask: masks(page),
          });
        });
      }
    });

    test.describe(`app · ${locale} · ${scheme}`, () => {
      test.use({ colorScheme: scheme, storageState: 'e2e/.auth/owner.json' });

      test('overview', async ({ page, world }) => {
        await page.goto(`${prefix(locale)}/dashboard/${world.orgSlug}`);
        await settle(page);
        await expect(page).toHaveScreenshot(`overview-${locale}-${scheme}.png`, {
          fullPage: true,
          mask: masks(page),
        });
      });

      test('projects', async ({ page, world }) => {
        await page.goto(`${prefix(locale)}/dashboard/${world.orgSlug}/projects`);
        await settle(page);
        await expect(page).toHaveScreenshot(`projects-${locale}-${scheme}.png`, {
          fullPage: true,
          mask: masks(page),
        });
      });
    });
  }
}
