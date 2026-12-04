import { expect, request } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';

import { randomIp } from './users';

/** An API client with its own cookie jar and client IP. */
export function apiContext(baseURL: string) {
  return request.newContext({
    baseURL,
    extraHTTPHeaders: { origin: baseURL, 'x-forwarded-for': randomIp() },
  });
}

export async function signInApi(context: APIRequestContext, email: string, password: string) {
  const response = await context.post('/api/auth/sign-in/email', { data: { email, password } });
  expect(response.ok(), `sign-in failed for ${email}`).toBeTruthy();
}
