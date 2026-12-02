import path from 'node:path';

import type { StorybookConfig } from '@storybook/nextjs-vite';

const stub = (name: string) => path.resolve(import.meta.dirname, 'stubs', name);

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-a11y', '@storybook/addon-themes'],
  framework: '@storybook/nextjs-vite',
  staticDirs: ['../public'],
  viteFinal: (viteConfig) => {
    const stubs = [
      { find: /^@\/actions\/.*$/u, replacement: stub('actions.ts') },
      { find: '@/libs/auth-client', replacement: stub('auth-client.ts') },
    ];
    const existing = viteConfig.resolve?.alias;
    const current = Array.isArray(existing)
      ? existing
      : Object.entries(existing ?? {}).map(([find, replacement]) => ({ find, replacement }));

    viteConfig.resolve = { ...viteConfig.resolve, alias: [...stubs, ...current] };
    return viteConfig;
  },
};

export default config;
