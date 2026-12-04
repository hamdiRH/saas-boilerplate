import { expect, test } from './fixtures';
import { signInAndGetOrgSlug } from './helpers/ui';
import { createUser } from './helpers/users';

test('an organization owner can rename and delete an organization', async ({
  page,
  request,
  baseURL,
}) => {
  const user = await createUser(request, baseURL);
  const orgSlug = await signInAndGetOrgSlug(page, user.email, user.password);

  const orgName = `E2E Workspace ${Date.now()}`;
  const newSlug = `e2e-workspace-${Date.now()}`;
  await page.goto(`/dashboard/${orgSlug}/settings`);
  const nameField = page.getByRole('textbox', { name: 'Name', exact: true }).filter({
    visible: true,
  });
  const slugField = page.getByRole('textbox', { name: 'URL name', exact: true }).filter({
    visible: true,
  });
  await expect(nameField).toHaveCount(1);
  await expect(slugField).toHaveCount(1);
  await nameField.fill(orgName);
  await slugField.fill(newSlug);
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
