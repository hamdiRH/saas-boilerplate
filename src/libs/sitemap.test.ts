import { describe, expect, it } from 'vitest';

import { PUBLIC_PAGES } from '@/config/site';

import { buildRobots, buildSitemap } from './sitemap';

const base = 'https://app.test';
const common = { baseUrl: base, pages: PUBLIC_PAGES, lastModified: new Date('2026-01-01') };

describe('buildSitemap', () => {
  it('lists every public page in every language with hreflang alternates', () => {
    const entries = buildSitemap({ ...common, indexing: true, includeLegal: true });
    expect(entries).toHaveLength(PUBLIC_PAGES.length * 2);

    const pricingFr = entries.find((entry) => entry.url === 'https://app.test/fr/pricing');
    expect(pricingFr?.alternates?.languages).toEqual({
      en: 'https://app.test/pricing',
      fr: 'https://app.test/fr/pricing',
    });
  });

  it('keeps legal templates out while they are noindex', () => {
    const urls = buildSitemap({ ...common, indexing: true, includeLegal: false }).map(
      (entry) => entry.url,
    );

    expect(urls.some((url) => /terms|privacy|cookies/u.test(url))).toBe(false);
    expect(urls).toContain('https://app.test/');
  });

  it('never exposes private areas', () => {
    const urls = buildSitemap({ ...common, indexing: true, includeLegal: true }).map(
      (entry) => entry.url,
    );

    expect(urls.some((url) => /dashboard|admin|sign-in|api/u.test(url))).toBe(false);
  });

  it('is empty while indexing is off', () => {
    expect(buildSitemap({ ...common, indexing: false, includeLegal: true })).toEqual([]);
  });
});

describe('buildRobots', () => {
  it('disallows everything while indexing is off', () => {
    expect(buildRobots({ baseUrl: base, indexing: false })).toEqual({
      rules: [{ userAgent: '*', disallow: '/' }],
    });
  });

  it('blocks private areas in every language and points to the sitemap', () => {
    const robots = buildRobots({ baseUrl: base, indexing: true });
    const rule = Array.isArray(robots.rules) ? robots.rules[0] : robots.rules;
    if (!rule) {
      throw new Error('Expected robots rules to contain a user-agent rule');
    }

    expect(rule.disallow).toEqual(
      expect.arrayContaining([
        '/dashboard',
        '/fr/dashboard',
        '/admin',
        '/fr/admin',
        '/api',
        '/sign-in',
        '/fr/sign-in',
      ]),
    );
    expect(robots.sitemap).toBe('https://app.test/sitemap.xml');
  });
});
