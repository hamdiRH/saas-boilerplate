import { expect, test } from './fixtures';
import { signInAndGetOrgSlug } from './helpers/ui';
import { createUser } from './helpers/users';

test('an organization owner can create, edit, search, and delete a project', async ({
  page,
  request,
  baseURL,
}) => {
  const user = await createUser(request, baseURL);
  const orgSlug = await signInAndGetOrgSlug(page, user.email, user.password);

  await page.goto(`/dashboard/${orgSlug}/projects`);
  await page.getByRole('button', { name: 'New project' }).click();
  const projectName = page.getByRole('textbox', { name: 'Name', exact: true }).filter({
    visible: true,
  });
  const projectDescription = page
    .getByRole('textbox', { name: 'Description', exact: true })
    .filter({ visible: true });
  await expect(projectName).toHaveCount(1);
  await expect(projectDescription).toHaveCount(1);
  await projectName.fill('E2E Project');
  await projectDescription.fill('Created by the project CRUD test');
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/dashboard/${orgSlug}/projects/[^/]+$`, 'u'));
  await expect(page.getByRole('heading', { name: 'E2E Project' })).toBeVisible();

  const editName = page.getByRole('textbox', { name: 'Name', exact: true }).filter({
    visible: true,
  });
  await expect(editName).toHaveCount(1);
  await editName.fill('Updated E2E Project');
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
  await expect(page.getByRole('heading', { name: 'No projects yet' })).toBeVisible();
});
