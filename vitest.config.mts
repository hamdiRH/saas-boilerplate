import path from 'node:path';

import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      'server-only': path.resolve(import.meta.dirname, 'tests/stubs/server-only.ts'),
    },
  },
  optimizeDeps: {
    include: ['better-auth/plugins/access'],
  },
  test: {
    coverage: {
      exclude: [
        'src/components/ui/**',
        'src/**/*.stories.*',
        'src/**/*.d.ts',
        'src/types/**',
        'src/locales/**',
        '**/*.test.*',
        'src/app/**/{page,layout,loading,error,global-error,not-found,default,template}.tsx',
        'src/proxy.ts',
      ],
      include: ['src/**/*.{ts,tsx}'],
      provider: 'v8',
      reporter: ['text-summary', 'lcov', 'html', 'json-summary'],
      thresholds: {
        branches: 52,
        functions: 51,
        lines: 50,
        statements: 50,
        'src/data/**': { lines: 63 },
        'src/libs/**': { lines: 80 },
      },
    },
    env: {
      // Safe defaults so modules that import Env.ts can load in tests
      AUTH_RATE_LIMIT: 'off',
      BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-123',
      NEXT_PUBLIC_APP_NAME: 'Test App',
      NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
    },
    // 🔍 Vitest `projects` API — verify in docs for your version
    projects: [
      {
        extends: true,
        test: {
          environment: 'node',
          exclude: ['tests/security/timing.test.ts'],
          include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
          name: 'unit',
        },
      },

      {
        extends: true,
        test: {
          browser: {
            enabled: true,
            headless: true,
            instances: [{ browser: 'chromium' }],
            provider: playwright() as never,
          },
          include: ['src/**/*.test.tsx'],
          name: 'browser',
          setupFiles: ['tests/browser-setup.ts'],
        },
      },
    ],
  },
});
