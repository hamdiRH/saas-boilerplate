import { passkeyClient } from '@better-auth/passkey/client';
import {
  adminClient,
  magicLinkClient,
  organizationClient,
  twoFactorClient,
} from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

import { ac, roles } from '@/libs/permissions';

// No baseURL → same origin. Works on localhost, preview URLs and production without config.
export const authClient = createAuthClient({
  plugins: [
    magicLinkClient(),
    organizationClient({ ac, roles }),
    passkeyClient(),
    twoFactorClient(),
    adminClient(),
  ],
});
