import { expect, test } from './fixtures';
import { signInAndGetOrgSlug } from './helpers/ui';
import { createUser } from './helpers/users';

test('the only organization owner cannot leave the organization', async ({
  page,
  request,
  baseURL,
}) => {
  const user = await createUser(request, baseURL);
  const orgSlug = await signInAndGetOrgSlug(page, user.email, user.password);

  await page.goto(`/dashboard/${orgSlug}/members`);
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Leave organization' })).toBeVisible();
  await page.getByRole('button', { name: 'Leave organization' }).click();

  await expect(
    page.getByText('An organization must keep at least one owner.', { exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(`/dashboard/${orgSlug}/members`);
});
