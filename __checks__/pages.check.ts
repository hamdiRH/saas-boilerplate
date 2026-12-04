import path from 'node:path';

import { BrowserCheck } from 'checkly/constructs';

const baseUrl = process.env.CHECKLY_BASE_URL ?? 'https://your-app.example.com';
const entrypoint = path.join(import.meta.dirname, 'pages.spec.ts');

export const publicPagesCheck = new BrowserCheck('public-pages', {
  name: 'Browser · landing and sign-in render',
  code: { entrypoint },
  environmentVariables: [{ key: 'BASE_URL', value: baseUrl }],
});
