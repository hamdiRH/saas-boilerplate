import { defineConfig, mergeConfig } from 'vitest/config';

import baseConfig from './vitest.config.mjs';

export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      projects: [
        {
          extends: true,
          test: {
            environment: 'node',
            include: ['tests/security/timing.test.ts'],
            name: 'timing',
          },
        },
      ],
    },
  }),
);
