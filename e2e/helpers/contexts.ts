import type { Browser, BrowserContext, Page } from '@playwright/test';

import { randomIp } from './users';

const contexts: BrowserContext[] = [];

/** A separate person with independent cookies and a client IP for rate limiting. */
export async function newPerson(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': randomIp() } });
  contexts.push(context);
  return context.newPage();
}

export async function closePeople() {
  await Promise.all(contexts.splice(0).map((context) => context.close()));
}
