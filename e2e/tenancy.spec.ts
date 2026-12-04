import { randomUUID } from 'node:crypto';

import { expect, test } from './fixtures';
import { closePeople, newPerson } from './helpers/contexts';
import { waitForEmail } from './helpers/inbox';
import { expectNotFound, signInViaUi } from './helpers/ui';
import { createUser } from './helpers/users';

test.afterEach(closePeople);

function slugFrom(url: string) {
  const segments = new URL(url).pathname.split('/').filter(Boolean);
  const dashboardIndex = segments.indexOf('dashboard');
  const slug = segments[dashboardIndex + 1];
  if (!slug) {
    throw new Error('The signed-in user should have a personal organization');
  }
  return slug;
}

test('owner invites a teammate; roles restrict what each can do', async ({
  browser,
  request,
  baseURL,
}) => {
  const owner = await createUser(request, baseURL);
  const mate = await createUser(request, baseURL);

  const ownerPage = await newPerson(browser);
  await ownerPage.goto('/sign-in');
  await signInViaUi(ownerPage, owner.email, owner.password);
  await ownerPage.waitForURL(/\/dashboard\/[^/]+$/u);
  const slug = slugFrom(ownerPage.url());

  await ownerPage.goto(`/dashboard/${slug}/projects`);
  await ownerPage.getByRole('button', { name: 'New project' }).click();
  await ownerPage.getByLabel('Name', { exact: true }).fill('Launch plan');
  await ownerPage.getByRole('button', { name: 'Create project' }).click();
  await expect(ownerPage).toHaveURL(/\/projects\/[^/]+$/u);
  const projectUrl = ownerPage.url();

  const since = Date.now();
  await ownerPage.goto(`/dashboard/${slug}/members`);
  const invitationEmail = ownerPage
    .getByRole('textbox', { name: 'Email address' })
    .filter({ visible: true });
  await expect(invitationEmail).toHaveCount(1);
  await invitationEmail.fill(mate.email);
  await ownerPage.getByRole('button', { name: 'Send invitation' }).click();
  await expect(ownerPage.getByText(`Invitation sent to ${mate.email}.`)).toBeVisible();

  const mail = await waitForEmail(mate.email, { since });
  expect(mail.subject).toContain('invited you');
  const [invitationUrl] = mail.links;
  if (!invitationUrl) {
    throw new Error('The invitation email should include an acceptance link');
  }

  const matePage = await newPerson(browser);
  await matePage.goto('/sign-in');
  await signInViaUi(matePage, mate.email, mate.password);
  await matePage.waitForURL(/\/dashboard\/[^/]+$/u);
  await matePage.goto(invitationUrl);
  await matePage.getByRole('button', { name: 'Accept invitation' }).click();
  await expect(matePage).toHaveURL(new RegExp(`/dashboard/${slug}$`, 'u'));

  await matePage.goto(projectUrl);
  await expect(matePage.getByRole('heading', { name: 'Launch plan' })).toBeVisible();
  await expect(matePage.getByRole('button', { name: 'Delete' })).toHaveCount(0);
  await matePage.goto(`/dashboard/${slug}/settings`);
  await expect(matePage).toHaveURL(new RegExp(`/dashboard/${slug}$`, 'u'));

  await ownerPage.reload();
  await ownerPage.getByRole('combobox', { name: `Role: ${mate.name}` }).click();
  await ownerPage.getByRole('option', { name: 'Admin' }).click();
  await expect(ownerPage.getByText('Role updated.')).toBeVisible();

  await matePage.goto(projectUrl);
  await expect(matePage.getByRole('button', { name: 'Delete' })).toBeVisible();
  await matePage.goto(`/dashboard/${slug}/settings`);
  await expect(matePage.getByRole('heading', { name: 'Organization settings' })).toBeVisible();
  await expect(matePage.getByRole('button', { name: 'Delete organization' })).toHaveCount(0);
});

test('another tenant’s project is a 404 — by URL tampering too', async ({
  browser,
  request,
  baseURL,
}) => {
  const alice = await createUser(request, baseURL);
  const bob = await createUser(request, baseURL);

  const bobPage = await newPerson(browser);
  await bobPage.goto('/sign-in');
  await signInViaUi(bobPage, bob.email, bob.password);
  await bobPage.waitForURL(/\/dashboard\/[^/]+$/u);
  const bobSlug = slugFrom(bobPage.url());
  await bobPage.goto(`/dashboard/${bobSlug}/projects`);
  await bobPage.getByRole('button', { name: 'New project' }).click();
  await bobPage.getByLabel('Name', { exact: true }).fill('Bob secret');
  await bobPage.getByRole('button', { name: 'Create project' }).click();
  await expect(bobPage).toHaveURL(/\/projects\/[^/]+$/u);
  const projectSegments = new URL(bobPage.url()).pathname.split('/').filter(Boolean);
  const bobProjectId = projectSegments.at(-1);
  if (!bobProjectId) {
    throw new Error('Project creation should navigate to the project details page');
  }

  const alicePage = await newPerson(browser);
  await alicePage.goto('/sign-in');
  await signInViaUi(alicePage, alice.email, alice.password);
  await alicePage.waitForURL(/\/dashboard\/[^/]+$/u);
  const aliceSlug = slugFrom(alicePage.url());

  const urls = [
    `/dashboard/${bobSlug}/projects/${bobProjectId}`,
    `/dashboard/${bobSlug}/projects`,
    `/dashboard/${aliceSlug}/projects/${bobProjectId}`,
  ];
  for (const url of urls) {
    // Sequential navigations are needed to assert the response and page for each tampered URL.
    // oxlint-disable-next-line eslint/no-await-in-loop
    const response = await alicePage.goto(url);
    // oxlint-disable-next-line eslint/no-await-in-loop
    await expectNotFound(alicePage, response);
  }
});

test('creating and switching organizations', async ({ browser, request, baseURL }) => {
  const user = await createUser(request, baseURL);
  const page = await newPerson(browser);
  const suffix = randomUUID().slice(0, 6);
  const organizationName = `Second Company ${suffix}`;
  const organizationSlug = `second-company-${suffix}`;
  await page.goto('/sign-in');
  await signInViaUi(page, user.email, user.password);
  await page.waitForURL(/\/dashboard\/[^/]+$/u);

  await page.getByRole('button', { name: 'Switch organization' }).click();
  await page.getByRole('menuitem', { name: 'Create organization' }).click();
  await page.getByLabel('Organization name').fill(organizationName);
  await expect(page.getByLabel('URL name')).toHaveValue(organizationSlug);
  await page.getByRole('button', { name: 'Create organization' }).click();
  await expect(page).toHaveURL(`/dashboard/${organizationSlug}`);

  await page.getByRole('button', { name: 'Switch organization' }).click();
  await expect(page.getByRole('menuitem', { name: organizationName })).toBeVisible();
});
