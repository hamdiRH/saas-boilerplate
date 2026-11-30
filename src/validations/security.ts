import { z } from 'zod';

export const passkeyNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: 'validation.passkeyName' })
    .max(40, { message: 'validation.passkeyName' }),
});
export type PasskeyNameInput = z.infer<typeof passkeyNameSchema>;

export const totpSchema = z.object({
  code: z.string().regex(/^\d{6}$/u, { message: 'validation.totpCode' }),
  trustDevice: z.boolean(),
});

export const backupCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(6, { message: 'validation.backupCode' })
    .max(32, { message: 'validation.backupCode' }),
  trustDevice: z.boolean(),
});

export type TotpInput = z.infer<typeof totpSchema>;
export type BackupCodeInput = z.infer<typeof backupCodeSchema>;
