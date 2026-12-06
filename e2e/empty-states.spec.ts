import { expect, test } from './fixtures';
import { apiContext, signInApi } from './helpers/api';
import { consentCookie } from './helpers/consent';
import { queryDb } from './helpers/db';
import { createUser } from './helpers/users';

test('a new organization shows a helpful empty state and working project action', async ({
  browser,
  baseURL,
}) => {
  if (!baseURL) {
    throw new TypeError('Playwright baseURL must be configured');
  }

  const api = await apiContext(baseURL);
  try {
    const user = await createUser(api, baseURL);
    await signInApi(api, user.email, user.password);
    const [organization] = await queryDb<{ slug: string }>(
      'select o.slug from organization o join member m on m.organization_id = o.id join "user" u on u.id = m.user_id where u.email = $1',
      [user.email],
    );
    if (!organization) {
      throw new Error('The new user should have a personal organization');
    }

    const context = await browser.newContext({
      baseURL,
      storageState: await api.storageState(),
    });
    await context.addCookies([consentCookie(baseURL)]);

    try {
      const page = await context.newPage();
      await page.goto(`/dashboard/${organization.slug}/projects`);
      await expect(page.getByRole('heading', { name: 'No projects yet' })).toBeVisible();
      // Scoped to #main: while streaming, React keeps a hidden copy of the segment outside it
      await expect(
        page
          .locator('#main')
          .getByText(
            'Projects group the work of your organization. Create the first one to get started.',
          ),
      ).toBeVisible();

      await page.getByRole('button', { name: 'Create a project', exact: true }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(
        page.getByRole('dialog').getByRole('heading', { name: 'New project' }),
      ).toBeVisible();
    } finally {
      await context.close();
    }
  } finally {
    await api.dispose();
  }
});
