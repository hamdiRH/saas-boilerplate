import { describe, expect, it } from 'vitest';

import { applyInit, buildEnvLocal, parseRepoUrl, slugify } from '../../scripts/lib/init-transforms';
import type { Answers } from '../../scripts/lib/init-transforms';

const answers: Answers = {
  name: 'Acme Cloud',
  slug: 'acme-cloud',
  description: 'Acme’s cloud',
  repoUrl: 'https://github.com/acme/cloud',
  owner: 'acme',
  repoName: 'cloud',
  locale: 'fr',
  accent: 'blue',
};

const files = () => ({
  'package.json': JSON.stringify({
    name: 'saas-boilerplate',
    version: '1.4.0',
    scripts: { dev: 'x' },
  }),
  'README.md':
    '<!-- init:title -->\n# SaaS Boilerplate\n<!-- /init:title -->\n[ci](https://github.com/hamdiRH/saas-boilerplate)\n<!-- init:description -->\n> old\n<!-- /init:description -->',
  LICENSE: 'Copyright (c) 2026 Hamdi',
  '.github/CODEOWNERS': '* @hamdiRH',
  'SECURITY.md': 'https://github.com/OWNER/REPO/security',
  'src/i18n/routing.ts': "export const routing = { locales: ['en', 'fr'], defaultLocale: 'en' };",
  'src/config/brand.ts':
    'social: { github: undefined as string | undefined, x: undefined as string | undefined }',
  '.env.example':
    '# comment\nNEXT_PUBLIC_APP_NAME="Nexora"\nNEXT_PUBLIC_ACCENT=neutral  # neutral | blue | green\n',
});

describe('applyInit', () => {
  it('renames the project everywhere that matters', () => {
    const out = applyInit(files(), answers);
    expect(JSON.parse(out['package.json'] ?? '{}')).toMatchObject({
      name: 'acme-cloud',
      description: 'Acme’s cloud',
      version: '0.0.0',
      repository: { url: 'git+https://github.com/acme/cloud.git' },
      scripts: { dev: 'x' },
    });
    expect(out['README.md']).toContain('# Acme Cloud');
    expect(out['README.md']).toContain('github.com/acme/cloud');
    expect(out['README.md']).toContain('> Acme’s cloud');
    expect(out['LICENSE']).toBe('Copyright (c) 2026 acme');
    expect(out['.github/CODEOWNERS']).toBe('* @acme');
    expect(out['SECURITY.md']).toBe('https://github.com/acme/cloud/security');
    expect(out['src/i18n/routing.ts']).toContain("defaultLocale: 'fr'");
    expect(out['src/config/brand.ts']).toContain("github: 'https://github.com/acme/cloud'");
    expect(out['.env.example']).toContain('NEXT_PUBLIC_APP_NAME="Acme Cloud"');
    expect(out['.env.example']).toContain('NEXT_PUBLIC_ACCENT=blue  # neutral | blue | green');
  });

  it('is idempotent: applying it again changes nothing', () => {
    const once = applyInit(files(), answers);
    expect(applyInit(once, answers)).toEqual(once);
  });

  it('ignores files that are not there', () => {
    expect(applyInit({}, answers)).toEqual({});
  });
});

describe('helpers', () => {
  it('slugifies names', () => {
    expect(slugify('Acme Cloud — Été!')).toBe('acme-cloud-ete');
  });

  it('parses GitHub URLs in both forms', () => {
    expect(parseRepoUrl('https://github.com/acme/cloud')).toEqual({
      owner: 'acme',
      repoName: 'cloud',
    });
    expect(parseRepoUrl('git@github.com:acme/cloud.git')).toEqual({
      owner: 'acme',
      repoName: 'cloud',
    });
    expect(parseRepoUrl('https://example.com/x')).toBeNull();
  });

  it('builds .env.local keeping an existing secret, or adding one', () => {
    const secret = 'x'.repeat(40);
    expect(buildEnvLocal(undefined, 'NEXT_PUBLIC_APP_NAME=a\n', secret, answers)).toContain(
      `BETTER_AUTH_SECRET=${secret}`,
    );
    const kept = buildEnvLocal(`BETTER_AUTH_SECRET=${'k'.repeat(40)}\n`, '', secret, answers);
    expect(kept).toContain('k'.repeat(40));
    expect(kept).not.toContain(secret);
  });
});
