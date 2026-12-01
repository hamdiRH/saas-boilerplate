import { expect, test } from './fixtures';
import { waitForEmail } from './helpers/inbox';
import { enableTotpViaUi, nextTotp } from './helpers/totp';
import { signInViaUi, signOutViaUi } from './helpers/ui';
import { createUser, uniqueEmail } from './helpers/users';
import { addVirtualAuthenticator } from './helpers/webauthn';

test.describe('magic link', () => {
  test('signs a new visitor in once, then the link is dead', async ({ page, browser }) => {
    const email = uniqueEmail();
    const since = Date.now();

    await page.goto('/sign-in');
    await page.getByRole('button', { name: 'Email me a sign-in link' }).click();
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByRole('button', { name: 'Send sign-in link' }).click();
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();

    const mail = await waitForEmail(email, { since });
    expect(mail.subject).toBe('Your sign-in link');
    const [link] = mail.links;
    if (!link) {
      throw new Error('Sign-in email did not contain a link');
    }

    await page.goto(link);
    await expect(page).toHaveURL(/\/dashboard\/[^/]+$/u);

    // Replay in a clean browser: the token has been consumed
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await otherPage.goto(link);
    await expect(otherPage).toHaveURL(/\/sign-in/u);
    await expect(
      otherPage.getByRole('alert').filter({ hasText: 'invalid or expired' }),
    ).toContainText('invalid or expired');
    await other.close();
  });
});

test.describe('passkeys', () => {
  test('register, sign in with the passkey, delete it', async ({ page, request, baseURL }) => {
    if (!baseURL) {
      throw new Error('Playwright baseURL is required');
    }
    const user = await createUser(request, baseURL);
    await addVirtualAuthenticator(page);

    await page.goto('/sign-in');
    await signInViaUi(page, user.email, user.password);
    await expect(page).toHaveURL(/\/dashboard\/[^/]+$/u);

    await page.goto('/dashboard/account/security');
    await page.getByLabel('Passkey name').fill('E2E key');
    await page.getByRole('button', { name: 'Add a passkey' }).click();
    await expect(page.getByText('Passkey added.')).toBeVisible();
    await expect(page.getByText('E2E key')).toBeVisible();

    await page.goto('/dashboard');
    await signOutViaUi(page);

    await page.goto('/sign-in');
    await page.getByRole('button', { name: 'Sign in with a passkey' }).click();
    await expect(page).toHaveURL(/\/dashboard\/[^/]+$/u);

    await page.goto('/dashboard/account/security');
    await page.getByRole('button', { name: 'Delete' }).first().click();
    await expect(page.getByText('Passkey removed.')).toBeVisible();
    await expect(page.getByText("You haven't added a passkey yet.")).toBeVisible();
  });
});

test.describe('two-factor authentication', () => {
  test('TOTP is required after the password, backup codes work once', async ({
    page,
    request,
    baseURL,
  }) => {
    // May wait for the next 30 s TOTP window (see nextTotp).
    test.setTimeout(120_000);
    if (!baseURL) {
      throw new Error('Playwright baseURL is required');
    }
    const user = await createUser(request, baseURL);

    await page.goto('/sign-in');
    await signInViaUi(page, user.email, user.password);
    await expect(page).toHaveURL(/\/dashboard\/[^/]+$/u);

    const { secret, backupCodes } = await enableTotpViaUi(page, user.password);
    expect(backupCodes).toHaveLength(10);
    await expect(page.getByText('Enabled', { exact: true })).toBeVisible();

    // 1) password → challenge, NOT the dashboard
    await signOutViaUi(page);
    await page.goto('/sign-in');
    await signInViaUi(page, user.email, user.password);
    await expect(page).toHaveURL(/\/two-factor/u);

    // No session yet, so the dashboard redirects to sign-in.
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/sign-in/u);

    // 2) wrong code, then the right one
    await signInViaUi(page, user.email, user.password);
    await page.getByLabel('Authentication code').fill('000000');
    await expect(page.getByRole('alert').filter({ hasText: 'not valid' })).toContainText(
      'not valid',
    );
    await page.getByLabel('Authentication code').fill(await nextTotp(secret));
    await expect(page).toHaveURL(/\/dashboard\/[^/]+$/u);

    // 3) backup code: works once
    const [code] = backupCodes;
    if (!code) {
      throw new Error('TOTP setup did not return a backup code');
    }

    await signOutViaUi(page);
    await page.goto('/sign-in');
    await signInViaUi(page, user.email, user.password);
    await page.getByRole('button', { name: 'Use a backup code instead' }).click();
    await page.getByLabel('Backup code').fill(code);
    await page.getByRole('button', { name: 'Verify' }).click();
    await expect(page).toHaveURL(/\/dashboard\/[^/]+$/u);

    await signOutViaUi(page);
    await page.goto('/sign-in');
    await signInViaUi(page, user.email, user.password);
    await page.getByRole('button', { name: 'Use a backup code instead' }).click();
    await page.getByLabel('Backup code').fill(code);
    await page.getByRole('button', { name: 'Verify' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'not valid' })).toContainText(
      'not valid',
    );
  });
});

test.describe('social sign-in', () => {
  test.skip(
    !process.env.CI,
    'Needs the dummy GITHUB_* env that Playwright sets for CI-mode servers: run with CI=1',
  );

  test('only configured providers are offered and the redirect is correct', async ({ page }) => {
    await page.goto('/sign-in');
    await expect(page.getByRole('button', { name: 'Continue with GitHub' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue with Facebook' })).toHaveCount(0);

    const authorize = page.waitForRequest(/github\.com\/login\/oauth\/authorize/u);
    // Never talk to GitHub during this test.
    await page.route('https://github.com/**', (route) => route.abort());
    await page.getByRole('button', { name: 'Continue with GitHub' }).click();

    const authorizeRequest = await authorize;
    const url = new URL(authorizeRequest.url());
    expect(url.searchParams.get('client_id')).toBe('e2e-github-id');
    expect(url.searchParams.get('redirect_uri')).toBe(
      'http://localhost:3000/api/auth/callback/github',
    );
    // CSRF protection is on.
    expect(url.searchParams.get('state')).toBeTruthy();
  });

  test('provider errors come back as readable messages', async ({ page }) => {
    await page.goto('/sign-in?error=account_not_linked');
    await expect(page.getByRole('alert').filter({ hasText: 'already registered' })).toContainText(
      'already registered',
    );
  });
});
