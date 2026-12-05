import { readFileSync } from 'node:fs';

import { test as base } from '@playwright/test';
import type { Browser, Page } from '@playwright/test';

import type { Persona, World } from './global-setup';
import { consentCookie } from './helpers/consent';
import { randomIp } from './helpers/users';

interface PersonaPages {
  world: World;
  ownerPage: Page;
  adminPage: Page;
  memberPage: Page;
  platformAdminPage: Page;
  _clientIp: undefined;
}

async function openAs(browser: Browser, baseURL: string | undefined, persona: Persona) {
  const context = await browser.newContext({
    baseURL,
    storageState: persona.state,
    extraHTTPHeaders: { 'x-forwarded-for': randomIp() },
  });
  await context.addCookies([consentCookie(baseURL ?? 'http://localhost:3000')]);
  return { page: await context.newPage(), close: () => context.close() };
}

export const test = base.extend<PersonaPages>({
  world: async ({ baseURL }, provide) => {
    if (!baseURL) {
      throw new TypeError('Playwright baseURL must be configured');
    }
    const world = JSON.parse(readFileSync('e2e/.auth/world.json', 'utf-8')) as World;
    await provide(world);
  },
  ownerPage: async ({ browser, baseURL, world }, provide) => {
    const opened = await openAs(browser, baseURL, world.owner);
    await provide(opened.page);
    await opened.close();
  },
  adminPage: async ({ browser, baseURL, world }, provide) => {
    const opened = await openAs(browser, baseURL, world.orgAdmin);
    await provide(opened.page);
    await opened.close();
  },
  memberPage: async ({ browser, baseURL, world }, provide) => {
    const opened = await openAs(browser, baseURL, world.member);
    await provide(opened.page);
    await opened.close();
  },
  platformAdminPage: async ({ browser, baseURL, world }, provide) => {
    const opened = await openAs(browser, baseURL, world.platformAdmin);
    await provide(opened.page);
    await opened.close();
  },
  _clientIp: [
    async ({ context, baseURL }, provide) => {
      await context.setExtraHTTPHeaders({ 'x-forwarded-for': randomIp() });
      await context.addCookies([consentCookie(baseURL ?? 'http://localhost:3000')]);
      await provide(undefined);
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
