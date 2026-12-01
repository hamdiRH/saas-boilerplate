import { expect, test } from './fixtures';
import { createUser } from './helpers/users';

test('an organization owner can create, edit, search, and delete a project', async ({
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

  await page.goto(`/dashboard/${orgSlug}/projects`);
  await page.getByRole('button', { name: 'New project' }).click();
  await page.getByLabel('Name', { exact: true }).fill('E2E Project');
  await page.getByLabel('Description', { exact: true }).fill('Created by the project CRUD test');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/dashboard/${orgSlug}/projects/[^/]+$`, 'u'));
  await expect(page.getByRole('heading', { name: 'E2E Project' })).toBeVisible();

  await page.getByLabel('Name', { exact: true }).fill('Updated E2E Project');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Updated E2E Project' })).toBeVisible();

  await page.goto(`/dashboard/${orgSlug}/projects`);
  await page.getByRole('search').getByLabel('Search projects').fill('Updated E2E');
  await page.getByRole('search').getByRole('button', { name: 'Search projects' }).click();
  await expect(page.getByRole('link', { name: 'Updated E2E Project' })).toBeVisible();

  await page.getByRole('link', { name: 'Updated E2E Project' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Delete this project? This cannot be undone.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page).toHaveURL(`/dashboard/${orgSlug}/projects`);
  await expect(page.getByText('No projects yet.')).toBeVisible();
});
