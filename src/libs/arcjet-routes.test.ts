import { describe, expect, it } from 'vitest';

import { classifyRoute } from './arcjet-routes';

describe('classifyRoute', () => {
  it('classifies page and authentication paths', () => {
    expect(classifyRoute('/dashboard')).toBe('page');
    expect(classifyRoute('/fr/sign-in')).toBe('page');
    expect(classifyRoute('/api/auth/sign-up/email')).toBe('auth-signup');
    expect(classifyRoute('/api/auth/sign-in/email')).toBe('auth-sign-in');
    expect(classifyRoute('/api/auth/sign-in/magic-link')).toBe('auth-email-link');
    expect(classifyRoute('/api/auth/request-password-reset')).toBe('auth-email-link');
    expect(classifyRoute('/api/auth/get-session')).toBe('auth-api');
  });

  it('does not classify similarly prefixed paths as authentication routes', () => {
    expect(classifyRoute('/api/authentication/sign-up')).toBe('page');
    expect(classifyRoute('/api/auth/sign-up-extra')).toBe('auth-api');
  });

  it('classifies contact submissions separately in every locale', () => {
    expect(classifyRoute('/contact', 'POST')).toBe('contact');
    expect(classifyRoute('/fr/contact', 'POST')).toBe('contact');
    expect(classifyRoute('/contact', 'GET')).toBe('page');
  });
});
