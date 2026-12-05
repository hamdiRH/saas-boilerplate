import { expect, test } from './fixtures';

test('the banner appears on a first visit and remembers the choice', async ({ page, context }) => {
  await context.clearCookies();
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Reject non-essential' })).toBeVisible();

  await page.getByRole('button', { name: 'Reject non-essential' }).click();
  await expect(page.getByRole('button', { name: 'Accept all' })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Accept all' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Cookie settings' }).click();
  await expect(page.getByRole('heading', { name: 'Cookie settings' })).toBeVisible();
});
