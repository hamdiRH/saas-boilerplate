export interface PublicPage {
  path: string;
  changeFrequency: 'weekly' | 'monthly' | 'yearly';
  priority: number;
  legal?: boolean;
}

export const PUBLIC_PAGES: readonly PublicPage[] = [
  { path: '/', changeFrequency: 'weekly', priority: 1 },
  { path: '/pricing', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/about', changeFrequency: 'yearly', priority: 0.5 },
  { path: '/contact', changeFrequency: 'yearly', priority: 0.5 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.3, legal: true },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.3, legal: true },
  { path: '/cookies', changeFrequency: 'yearly', priority: 0.3, legal: true },
];

export const PRIVATE_PREFIXES = [
  '/dashboard',
  '/admin',
  '/api',
  '/sign-in',
  '/sign-up',
  '/forgot-password',
  '/reset-password',
  '/two-factor',
  '/verify-email',
  '/accept-invitation',
] as const;
