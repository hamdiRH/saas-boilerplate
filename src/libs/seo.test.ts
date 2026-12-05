import { describe, expect, it } from 'vitest';

import { buildAlternates, buildMetadata, pageUrl } from './seo';

const base = 'https://app.test';

describe('pageUrl', () => {
  it('omits the prefix for the default language', () => {
    expect(pageUrl(base, 'en', '/pricing')).toBe('https://app.test/pricing');
    expect(pageUrl(base, 'fr', '/pricing')).toBe('https://app.test/fr/pricing');
    expect(pageUrl(base, 'fr', '/')).toBe('https://app.test/fr');
  });
});

describe('buildAlternates', () => {
  it('canonical points at the page itself in its language', () => {
    expect(buildAlternates(base, 'fr', '/about').canonical).toBe('https://app.test/fr/about');
  });

  it('hreflang is symmetric across every language', () => {
    const fromEn = buildAlternates(base, 'en', '/pricing').languages;
    const fromFr = buildAlternates(base, 'fr', '/pricing').languages;

    expect(fromFr).toEqual(fromEn);
    expect(fromEn).toMatchObject({
      en: 'https://app.test/pricing',
      fr: 'https://app.test/fr/pricing',
      'x-default': 'https://app.test/pricing',
    });
  });
});

describe('buildMetadata', () => {
  const input = {
    baseUrl: base,
    siteName: 'Acme',
    locale: 'fr' as const,
    path: '/pricing',
    title: 'Tarifs',
    description: 'Des tarifs simples',
    indexable: true,
  };

  it('fills title, description, Open Graph and Twitter consistently', () => {
    const meta = buildMetadata(input);

    expect(meta.title).toBe('Tarifs');
    expect(meta.description).toBe('Des tarifs simples');
    expect(meta.openGraph).toMatchObject({
      url: 'https://app.test/fr/pricing',
      siteName: 'Acme',
      locale: 'fr_FR',
      images: ['https://app.test/fr/opengraph-image'],
      alternateLocale: ['en_US'],
    });
    expect(meta.twitter).toMatchObject({
      card: 'summary_large_image',
      title: 'Tarifs',
      images: ['https://app.test/fr/twitter-image'],
    });
  });

  it('can use an absolute title for the home page', () => {
    expect(buildMetadata({ ...input, absoluteTitle: true }).title).toEqual({
      absolute: 'Tarifs',
    });
  });

  it('marks non-indexable pages noindex and indexable pages index', () => {
    expect(buildMetadata({ ...input, indexable: false }).robots).toEqual({
      index: false,
      follow: false,
    });
    expect(buildMetadata(input).robots).toEqual({ index: true, follow: true });
  });
});
