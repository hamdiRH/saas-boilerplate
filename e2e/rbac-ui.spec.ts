import { expect, test } from './fixtures';
import { expectNotFound } from './helpers/ui';

test.describe('role-dependent UI', () => {
  test('owner: settings, project deletion and member management', async ({ ownerPage, world }) => {
    await ownerPage.goto(`/dashboard/${world.orgSlug}/settings`);
    await expect(ownerPage.getByRole('heading', { name: 'Organization settings' })).toBeVisible();
    await expect(ownerPage.getByRole('button', { name: 'Delete organization' })).toBeVisible();

    await ownerPage.goto(`/dashboard/${world.orgSlug}/projects/${world.project.id}`);
    await expect(ownerPage.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();

    await ownerPage.goto(`/dashboard/${world.orgSlug}/members`);
    await expect(ownerPage.getByRole('button', { name: 'Transfer ownership' })).toBeVisible();
  });

  test('organization admin: can manage projects but not delete the organization', async ({
    adminPage,
    world,
  }) => {
    await adminPage.goto(`/dashboard/${world.orgSlug}/settings`);
    await expect(adminPage.getByRole('heading', { name: 'Organization settings' })).toBeVisible();
    await expect(adminPage.getByRole('button', { name: 'Delete organization' })).toHaveCount(0);

    await adminPage.goto(`/dashboard/${world.orgSlug}/projects/${world.project.id}`);
    await expect(adminPage.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();
  });

  test('member: read and edit projects, but cannot open settings or invite', async ({
    memberPage,
    world,
  }) => {
    await memberPage.goto(`/dashboard/${world.orgSlug}/settings`);
    await expect(memberPage).toHaveURL(new RegExp(`/dashboard/${world.orgSlug}$`, 'u'));

    await memberPage.goto(`/dashboard/${world.orgSlug}/projects/${world.project.id}`);
    await expect(memberPage.getByRole('heading', { name: world.project.name })).toBeVisible();
    await expect(memberPage.getByRole('button', { name: 'Delete', exact: true })).toHaveCount(0);
    await expect(memberPage.getByRole('button', { name: 'Save changes' })).toBeVisible();

    await memberPage.goto(`/dashboard/${world.orgSlug}/members`);
    await expect(memberPage.getByRole('button', { name: 'Send invitation' })).toHaveCount(0);
  });

  test('platform admin reaches the console; organization owner does not', async ({
    platformAdminPage,
    ownerPage,
  }) => {
    await platformAdminPage.goto('/admin/users');
    await expect(platformAdminPage.getByRole('heading', { name: 'Users' })).toBeVisible();

    const denied = await ownerPage.goto('/admin/users');
    await expectNotFound(ownerPage, denied);
  });
});
