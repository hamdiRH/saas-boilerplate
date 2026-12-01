import { expect, test } from './fixtures';
import { createUser } from './helpers/users';

test('an organization owner can rename and delete an organization', async ({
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

  const orgName = `E2E Workspace ${Date.now()}`;
  const newSlug = `e2e-workspace-${Date.now()}`;
  await page.goto(`/dashboard/${orgSlug}/settings`);
  await page.getByLabel('Name', { exact: true }).fill(orgName);
  await page.getByLabel('URL name', { exact: true }).fill(newSlug);
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page).toHaveURL(`/dashboard/${newSlug}/settings`);

  await page.getByRole('button', { name: 'Delete organization', exact: true }).click();
  const dialog = page.getByRole('dialog');
  const deleteButton = dialog.getByRole('button', { name: 'Delete permanently' });
  await expect(deleteButton).toBeDisabled();
  await dialog.getByLabel('Organization name', { exact: true }).fill(orgName);
  await expect(deleteButton).toBeEnabled();
  await deleteButton.click();

  await expect(page).toHaveURL('/dashboard/new-organization');
});
