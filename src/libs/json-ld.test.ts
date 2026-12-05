import { describe, expect, it } from 'vitest';

import {
  breadcrumbJsonLd,
  faqPageJsonLd,
  organizationJsonLd,
  serializeJsonLd,
  softwareApplicationJsonLd,
  webSiteJsonLd,
} from './json-ld';

describe('serializeJsonLd', () => {
  it('escapes script-closing content while preserving JSON values', () => {
    const name = '</script><script>alert(1)</script>\u2028\u2029';
    const output = serializeJsonLd({ name });

    expect(output).not.toContain('</script>');
    expect(output).not.toContain('<');
    expect(output).not.toContain('\u2028');
    expect(output).not.toContain('\u2029');
    expect(JSON.parse(output)).toEqual({ name });
  });

  it('throws when the value cannot be serialized as JSON', () => {
    expect(() => serializeJsonLd(undefined)).toThrow('JSON-LD data must be serializable.');
  });
});

describe('structured data builders', () => {
  it('builds Organization data and omits empty sameAs', () => {
    expect(
      organizationJsonLd({
        name: 'Acme',
        url: 'https://acme.test',
        logo: 'https://acme.test/icon',
      }),
    ).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Acme',
      url: 'https://acme.test',
      logo: 'https://acme.test/icon',
    });
    expect(
      organizationJsonLd({
        name: 'Acme',
        url: 'https://acme.test',
        logo: 'https://acme.test/icon',
      }),
    ).not.toHaveProperty('sameAs');
  });

  it('WebSite lists every configured language', () => {
    expect(webSiteJsonLd({ name: 'Acme', url: 'https://acme.test' })).toMatchObject({
      '@type': 'WebSite',
      inLanguage: ['en', 'fr'],
    });
  });

  it('SoftwareApplication has category, operating system and offer', () => {
    expect(
      softwareApplicationJsonLd({ name: 'Acme', description: 'Starter', url: 'https://acme.test' }),
    ).toMatchObject({
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    });
  });

  it('FAQPage mirrors the visible question and answer', () => {
    expect(faqPageJsonLd([{ question: 'Q1?', answer: 'A1' }]).mainEntity[0]).toEqual({
      '@type': 'Question',
      name: 'Q1?',
      acceptedAnswer: { '@type': 'Answer', text: 'A1' },
    });
  });

  it('BreadcrumbList positions start at one', () => {
    const data = breadcrumbJsonLd([
      { name: 'Home', url: 'https://acme.test' },
      { name: 'Pricing', url: 'https://acme.test/pricing' },
    ]);

    expect(data.itemListElement.map((entry) => entry.position)).toEqual([1, 2]);
  });
});
