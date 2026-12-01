import { expect, it } from 'vitest';

import { computeSecurityScore } from './security-score';

it('counts the enabled protections', () => {
  expect(
    computeSecurityScore({ emailVerified: true, twoFactorEnabled: false, passkeyCount: 0 }),
  ).toMatchObject({ count: 1, total: 3 });
  expect(
    computeSecurityScore({ emailVerified: true, twoFactorEnabled: true, passkeyCount: 2 }),
  ).toMatchObject({ count: 3, total: 3 });
});
