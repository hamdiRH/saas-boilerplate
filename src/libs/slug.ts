const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

const RESERVED = new Set([
  'admin',
  'api',
  'account',
  'dashboard',
  'new',
  'new-organization',
  'settings',
  'sign-in',
  'sign-up',
  'verify-email',
  'forgot-password',
  'reset-password',
  'two-factor',
  'accept-invitation',
  'en',
  'fr',
  'www',
  'app',
  'support',
  'help',
]);

export const isReservedSlug = (slug: string) => RESERVED.has(slug);

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replaceAll(/[\u0300-\u036F]/gu, '')
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-+|-+$/gu, '')
    .slice(0, 40)
    .replaceAll(/-+$/gu, '');
}

export type SlugCheck = 'ok' | 'format' | 'reserved';

export function checkSlug(slug: string): SlugCheck {
  if (slug.length < 3 || slug.length > 40 || !SLUG_REGEX.test(slug)) {
    return 'format';
  }
  return isReservedSlug(slug) ? 'reserved' : 'ok';
}
