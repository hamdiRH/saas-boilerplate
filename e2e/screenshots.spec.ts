import { expect, test } from './fixtures';

test.skip(!process.env.E2E_SCREENSHOTS, 'Run with E2E_SCREENSHOTS=1 (pnpm docs:screenshots)');
test.use({ viewport: { width: 1280, height: 800 } });

const screenshot = (name: string) => ({ path: `docs/images/${name}.png` });

test('landing page', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.screenshot(screenshot('landing-light'));

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveClass(/dark/u);
  await page.screenshot(screenshot('landing-dark'));
});

test('dashboard and projects', async ({ ownerPage, world }) => {
  await ownerPage.goto(`/dashboard/${world.orgSlug}/projects`);
  await expect(ownerPage.getByText(world.project.name)).toBeVisible();
  await ownerPage.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await ownerPage.screenshot(screenshot('projects'));
});

test('account security', async ({ ownerPage }) => {
  await ownerPage.goto('/dashboard/account/security');
  await expect(ownerPage.locator('main#main')).toBeVisible();
  await ownerPage.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await ownerPage.screenshot(screenshot('security'));
});
