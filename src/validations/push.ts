import { z } from 'zod';

// Only real browser push services: any other host would let a user make the server call internal URLs.
const PUSH_HOSTS =
  /(?:^|\.)(?:fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/u;

// Messages are i18n KEYS (see src/locales/*.json → "validation")
const httpsUrl = z
  .url({ message: 'validation.invalid' })
  .max(2048, { message: 'validation.invalid' })
  .refine((value) => value.startsWith('https://'), { message: 'validation.invalid' });

const httpsEndpoint = httpsUrl.refine(
  (value) => {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.port && PUSH_HOSTS.test(url.hostname);
  },
  { message: 'validation.invalid' },
);

export const pushSubscriptionSchema = z.object({
  endpoint: httpsEndpoint,
  expirationTime: z.number().nullable().optional(),
  keys: z.object({
    auth: z.string().min(1).max(64),
    p256dh: z.string().min(1).max(256),
  }),
});

// Removing a subscription never contacts the endpoint, so any https URL may be named.
export const unsubscribePushSchema = z.object({ endpoint: httpsUrl });
