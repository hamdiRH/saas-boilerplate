import { expect, test } from './fixtures';
import { makeAdmin } from './helpers/admin';
import { closePeople, newPerson } from './helpers/contexts';
import { queryDb } from './helpers/db';
import { expectNotFound, signInViaUi } from './helpers/ui';
import { createUser } from './helpers/users';

test.afterEach(closePeople);

test('admin bans, unbans and impersonates — and everything is audited', async ({
  browser,
  request,
  baseURL,
}) => {
  const adminUser = await createUser(request, baseURL);
  const target = await createUser(request, baseURL);
  await makeAdmin(adminUser.email);

  const adminPage = await newPerson(browser);
  await adminPage.goto('/sign-in');
  await signInViaUi(adminPage, adminUser.email, adminUser.password);
  await adminPage.waitForURL(/\/dashboard\/[^/]+$/u);

  const targetPage = await newPerson(browser);
  await targetPage.goto('/sign-in');
  await signInViaUi(targetPage, target.email, target.password);
  await targetPage.waitForURL(/\/dashboard\/[^/]+$/u);

  await adminPage.goto('/admin/users');
  const userSearch = adminPage
    .getByRole('textbox', { name: 'Search by email or name' })
    .filter({ visible: true });
  await expect(userSearch).toHaveCount(1);
  await userSearch.fill(target.email);
  await adminPage.keyboard.press('Enter');
  await adminPage.getByRole('link', { name: 'View' }).first().click();
  await expect(adminPage.getByText(target.email, { exact: true }).first()).toBeVisible();

  await adminPage.getByLabel('Reason (optional)').fill('E2E test');
  await adminPage.getByRole('button', { name: 'Ban user' }).click();
  await expect(adminPage.getByText('User banned and signed out everywhere.')).toBeVisible();
  await targetPage.reload();
  await expect(targetPage).toHaveURL(/\/sign-in/u);

  await adminPage.getByRole('button', { name: 'Unban user' }).click();
  await expect(adminPage.getByText('User unbanned.')).toBeVisible();

  await adminPage.getByRole('button', { name: 'Impersonate' }).click();
  await expect(adminPage).toHaveURL(/\/dashboard/u);
  await expect(adminPage.getByText('You are impersonating')).toContainText(target.email);
  await adminPage.getByRole('button', { name: 'Stop impersonating' }).click();
  await expect(adminPage).toHaveURL(/\/admin\/users/u);

  const [userRow] = await queryDb<{ id: string }>('select id from "user" where email = $1', [
    target.email,
  ]);
  if (!userRow) {
    throw new Error('The target user should still exist after the admin actions');
  }
  const events = await queryDb<{ action: string }>(
    'select action from audit_log where target_id = $1 order by created_at',
    [userRow.id],
  );
  expect(events.map((event) => event.action)).toEqual([
    'user.ban',
    'user.unban',
    'impersonation.start',
    'impersonation.stop',
  ]);
});

test('non-admins cannot reach the admin console', async ({ page, request, baseURL }) => {
  const user = await createUser(request, baseURL);
  await page.goto('/sign-in');
  await signInViaUi(page, user.email, user.password);
  await page.waitForURL(/\/dashboard\/[^/]+$/u);

  const response = await page.goto('/admin/users');
  await expectNotFound(page, response);
});
