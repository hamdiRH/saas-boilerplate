import { expect, it } from 'vitest';

import { secretFromTotpUri } from './totp';

it('extracts and groups the secret', () => {
  expect(secretFromTotpUri('otpauth://totp/App:ada@x.co?secret=JBSWY3DPEHPK3PXP&issuer=App')).toBe(
    'JBSW Y3DP EHPK 3PXP',
  );
});
