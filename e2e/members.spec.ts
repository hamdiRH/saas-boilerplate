import { expect, test } from './fixtures';
import { createUser } from './helpers/users';

test('the only organization owner cannot leave the organization', async ({
  page,
  request,
  baseURL,
}) => {
  const user = await createUser(request, baseURL);
  await page.goto('/sign-in');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.goto('/dashboard');

  const pathSegments = new URL(page.url()).pathname.split('/').filter(Boolean);
  const dashboardIndex = pathSegments.indexOf('dashboard');
  if (dashboardIndex === -1) {
    throw new Error('The signed-in user is not on the dashboard');
  }
  const orgSlug = pathSegments[dashboardIndex + 1];
  if (orgSlug === undefined) {
    throw new Error('The signed-in user has no default organization');
  }

  await page.goto(`/dashboard/${orgSlug}/members`);
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Leave organization' })).toBeVisible();
  await page.getByRole('button', { name: 'Leave organization' }).click();

  await expect(
    page.getByText('An organization must keep at least one owner.', { exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(`/dashboard/${orgSlug}/members`);
});
