import { existsSync, readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

import { routing } from '@/i18n/routing';

const config = readFileSync('crowdin.yml', 'utf-8');

it('uploads the source-language file that exists', () => {
  expect(config).toContain(`/src/locales/${routing.defaultLocale}.json`);
  expect(existsSync(`src/locales/${routing.defaultLocale}.json`)).toBe(true);
});

it('maps translations to the files the app loads', () => {
  expect(config).toContain('/src/locales/%two_letters_code%.json');
  for (const locale of routing.locales) {
    expect(existsSync(`src/locales/${locale}.json`), locale).toBe(true);
  }
});

it('keeps credentials out of the repository', () => {
  expect(config).not.toMatch(/api_token:\s*['"]?[A-Za-z0-9]{20,}/u);
  expect(config).toContain('api_token_env');
});
