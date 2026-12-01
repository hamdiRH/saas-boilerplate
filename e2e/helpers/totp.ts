import { setTimeout } from 'node:timers/promises';

import type { Page } from '@playwright/test';
import { authenticator } from 'otplib';

const lastStep = new Map<string, number>();
const step = () => Math.floor(Date.now() / 30_000);

/**
 * A TOTP code can only be used once per 30 s window. If this secret already produced a code in the
 * current window, wait for the next one — deterministic instead of flaky (risk R-07).
 */
export async function nextTotp(secret: string): Promise<string> {
  if (lastStep.get(secret) === step()) {
    await setTimeout(30_000 - (Date.now() % 30_000) + 500);
  }
  lastStep.set(secret, step());
  return authenticator.generate(secret);
}

/** Runs the enrolment wizard in the UI. Returns the secret and the backup codes. */
export async function enableTotpViaUi(page: Page, password: string) {
  await page.goto('/dashboard/account/security');
  await page.getByLabel('Confirm your password').fill(password);
  await page.getByRole('button', { name: 'Enable two-factor' }).click();

  const manualKey = await page.getByText("Can't scan?").locator('code').textContent();
  const secret = manualKey?.replaceAll(/\s+/gu, '');
  if (!secret) {
    throw new Error('TOTP setup did not render a usable manual key');
  }

  await page.getByLabel('6-digit code').fill(await nextTotp(secret));
  await page.getByRole('button', { name: 'Verify and enable' }).click();

  const list = page.getByRole('list', { name: 'Save your backup codes' });
  await list.waitFor({ state: 'visible' });
  const backupCodeTexts = await list.getByRole('listitem').allInnerTexts();
  const backupCodes = backupCodeTexts.map((text) => text.trim());

  await page.getByRole('checkbox', { name: 'I have saved my backup codes' }).check();
  await page.getByRole('button', { name: 'Done' }).click();
  return { secret, backupCodes };
}
