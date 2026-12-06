import { expect, test } from './fixtures';

for (const { path, title } of [
  { path: '/terms', title: 'Terms of service' },
  { path: '/privacy', title: 'Privacy policy' },
  { path: '/cookies', title: 'Cookie policy' },
]) {
  test(`${path} displays the legal template notice`, async ({ page }) => {
    await page.goto(path);

    await expect(page.getByRole('note')).toContainText('not legal advice');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  });
}

test('cookie policy lets visitors reopen their consent choices', async ({ page }) => {
  await page.goto('/cookies');
  await page.getByRole('button', { name: 'Change your choices' }).click();

  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cookie settings' })).toBeVisible();
});
