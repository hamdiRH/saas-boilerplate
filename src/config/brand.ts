import { Env } from '@/libs/env';

export const brand = {
  name: Env.NEXT_PUBLIC_APP_NAME,
  tagline: 'Build. Ship. Grow.',
  url: Env.NEXT_PUBLIC_APP_URL,
  supportEmail: Env.NEXT_PUBLIC_SUPPORT_EMAIL,
  social: {
    github: undefined as string | undefined,
    x: undefined as string | undefined,
  },
} as const;
