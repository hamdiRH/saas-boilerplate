import { expect, it } from 'vitest';

import { backupCodeSchema, passkeyNameSchema, totpSchema } from './security';

it('accepts 1–40 characters after trimming', () => {
  expect(passkeyNameSchema.safeParse({ name: '  Work laptop ' }).success).toBe(true);
  expect(passkeyNameSchema.safeParse({ name: '   ' }).success).toBe(false);
  expect(passkeyNameSchema.safeParse({ name: 'x'.repeat(41) }).success).toBe(false);
});

it('validates TOTP and backup-code challenges', () => {
  expect(totpSchema.safeParse({ code: '123456', trustDevice: false }).success).toBe(true);
  expect(totpSchema.safeParse({ code: '12345', trustDevice: false }).success).toBe(false);
  expect(backupCodeSchema.parse({ code: ' ABCDEF ', trustDevice: true }).code).toBe('ABCDEF');
  expect(backupCodeSchema.safeParse({ code: 'x'.repeat(33), trustDevice: false }).success).toBe(
    false,
  );
});
