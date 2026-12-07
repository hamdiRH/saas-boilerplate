import type { KnipConfig } from 'knip';

process.env.SKIP_ENV_VALIDATION ??= '1';

const config: KnipConfig = {
  // Knip's Next.js plugin already treats app-router files (page, layout, route, …) as entries.
  entry: [
    // 'src/proxy.ts',
    'src/templates/emails/**/*.tsx',
    'scripts/**/*.{ts,mjs}',
    'src/sw/{sw,kill}.ts',
    // @strip:sentry:start
    'src/sentry.server.config.ts',
    // @strip:sentry:end
    'src/libs/auth-providers.ts',
    // @strip:checkly:start
    'checkly.config.ts',
    '__checks__/**/*.ts',
    // @strip:checkly:end
    // @strip:storybook:start
    '.storybook/stubs/*.ts',
    // @strip:storybook:end
    // 'e2e/**/*.ts',
    // 'src/**/*.stories.{ts,tsx}',
    // 'src/**/*.test.{ts,tsx}',
    // 'tests/**/*.ts',
  ],
  // shadcn primitives intentionally export more than we use
  ignore: ['src/components/ui/**', 'src/db/**', 'src/libs/auth.ts'],
  // Geist is consumed as a font asset path so its preload option can be configured.
  // UI primitives are intentionally ignored as entry points, including their package imports.
  ignoreDependencies: [
    '@faker-js/faker',
    '@react-email/ui',
    '@semantic-release/github',
    '@semantic-release/npm',
    'conventional-changelog-conventionalcommits',
    'geist',
  ],
  project: ['src/**/*.{ts,tsx,css}', 'scripts/**/*.{ts,mjs}'],
};

export default config;
