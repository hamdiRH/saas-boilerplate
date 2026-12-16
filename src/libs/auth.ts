import 'server-only';
import { randomUUID } from 'node:crypto';

import { passkey } from '@better-auth/passkey';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware, getSessionFromCtx } from 'better-auth/api';
import { nextCookies } from 'better-auth/next-js';
import { admin, magicLink, organization, twoFactor } from 'better-auth/plugins';

import {
  createPersonalOrganization,
  deleteSoleMemberOrganizations,
  findBlockingOrganizations,
  findMembership,
} from '@/data/org-queries';
import { db } from '@/db/client';
import * as schema from '@/db/schema';
import type { DbLike } from '@/db/types';
import {
  sendChangeEmailEmail,
  sendInvitationEmail,
  sendResetPasswordEmail,
  sendVerificationEmail,
  sendMagicLinkEmail,
  sendOtpEmail,
} from '@/libs/auth-emails';
import { ACCOUNT_LINKING } from '@/libs/auth-linking';
import { decideMagicLink } from '@/libs/auth-magic-link';
import { buildPasskeyConfig } from '@/libs/auth-passkey';
import {
  buildSocialProviders,
  buildTrustedOrigins,
  getEnabledProviders,
  incompleteProviders,
} from '@/libs/auth-providers';
import { Env } from '@/libs/env';
import { isBlockedWhileImpersonating } from '@/libs/impersonation-guard';
import { takeInvitationSend, trackInvitationSend } from '@/libs/invitation-send-tracker';
import { assignableRoles } from '@/libs/org-members';
import { ac, roles } from '@/libs/permissions';
import { runInBackground } from '@/utils/background';
import { createOrgSchema } from '@/validations/org';

import { SESSION_FRESH_SECONDS } from './auth-constants';
import { AUTH_RATE_LIMIT_DEFAULT, AUTH_RATE_LIMIT_RULES } from './auth-rate-limit';
import { getLogger } from './logger';

interface AuthEmailData {
  user: { email: string; name: string };
  url: string;
}

const enabledProviderIds = getEnabledProviders(Env).map((provider) => provider.id);

for (const id of incompleteProviders(Env)) {
  getLogger('auth').warning(
    'Social provider "{id}" has only one of CLIENT_ID / CLIENT_SECRET set — ignoring it',
    { id },
  );
}

/** Factory so integration tests can run the real auth stack on an in-memory database. */
export function createAuth(database: DbLike) {
  return betterAuth({
    account: { accountLinking: ACCOUNT_LINKING },
    advanced: {
      // 🔍 older versions: advanced.generateId
      database: { generateId: () => randomUUID() },
      // Rate limiting trusts this header, so it must be one YOUR proxy sets/overwrites (see env.ts).
      ipAddress: { ipAddressHeaders: [Env.AUTH_IP_HEADER] },
      useSecureCookies: Env.NODE_ENV === 'production',
    },
    appName: Env.NEXT_PUBLIC_APP_NAME,
    baseURL: Env.NEXT_PUBLIC_APP_URL,
    database: drizzleAdapter(database, { provider: 'pg', schema }),
    databaseHooks: {
      user: {
        create: {
          after: async (created) => {
            if (!Env.AUTO_CREATE_PERSONAL_ORG) {
              return;
            }
            try {
              await createPersonalOrganization(database, {
                id: created.id,
                name: created.name,
                email: created.email,
              });
            } catch (error) {
              getLogger('auth').error('Could not create the personal organization', { error });
            }
          },
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      maxPasswordLength: 128,
      minPasswordLength: 12,
      requireEmailVerification: true,
      // 1 hour (seconds)
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }: AuthEmailData, request: Request | undefined) => {
        runInBackground(() => sendResetPasswordEmail({ request, url, user }));
        return Promise.resolve();
      },
    },
    emailVerification: {
      autoSignInAfterVerification: true,
      // 1 hour (seconds)
      expiresIn: 60 * 60,
      // we re-send explicitly from the sign-in form (S2-T08) so the link carries the right callbackURL
      sendOnSignIn: false,
      sendOnSignUp: true,
      sendVerificationEmail: ({ user, url }: AuthEmailData, request: Request | undefined) => {
        runInBackground(() => sendVerificationEmail({ request, url, user }));
        return Promise.resolve();
      },
    },
    // Dangerous endpoints are reachable only through our Server Actions (auth.api.*), which add the
    // role, last-owner, MFA and audit rules. disabledPaths blocks the public HTTP route only.
    disabledPaths: [
      ...[
        'set-role',
        'create-user',
        'update-user',
        'set-user-password',
        'remove-user',
        'ban-user',
        'unban-user',
        'impersonate-user',
        'revoke-user-session',
        'revoke-user-sessions',
        'list-users',
        'get-user',
        'list-user-sessions',
      ].map((name) => `/admin/${name}`),
      '/organization/delete',
      '/organization/remove-member',
      '/organization/update-member-role',
      '/organization/leave',
    ],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (!isBlockedWhileImpersonating(ctx.path)) {
          return;
        }
        const current = await getSessionFromCtx(ctx);
        if (current?.session.impersonatedBy) {
          throw new APIError('FORBIDDEN', {
            code: 'BLOCKED_WHILE_IMPERSONATING',
            message: 'This action is not available while impersonating a user.',
          });
        }
      }),
    },

    // Required so cookies set inside Server Actions reach the browser
    plugins: [
      twoFactor({
        // Backup codes: 10 single-use codes (plugin default) — shown ONCE at enrollment
        issuer: Env.TOTP_ISSUER ?? Env.NEXT_PUBLIC_APP_NAME,
        otpOptions: {
          // minutes the emailed code stays valid
          period: 5,
          // 🔍 option shape: `sendOTP({ user, otp }, request)`
          sendOTP: ({ user, otp }, request) => {
            if (!Env.AUTH_EMAIL_OTP_ENABLED) {
              return;
            }
            runInBackground(() => sendOtpEmail({ user, code: otp, request: request?.request }));
          },
        },
      }),
      organization({
        allowUserToCreateOrganization: true,
        organizationLimit: Env.ORG_CREATION_LIMIT_PER_USER,
        creatorRole: 'owner',
        invitationExpiresIn: 60 * 60 * 24 * Env.INVITATION_EXPIRES_DAYS,
        ac,
        roles,
        sendInvitationEmail: (data, request) => {
          const url = new URL(
            `/accept-invitation/${encodeURIComponent(data.id)}`,
            Env.NEXT_PUBLIC_APP_URL,
          ).toString();
          return trackInvitationSend(
            data.id,
            sendInvitationEmail({
              to: data.email,
              inviter: data.inviter.user.name || data.inviter.user.email,
              org: data.organization.name,
              role: data.role,
              url,
              request,
            }),
          );
        },
        cancelPendingInvitationsOnReInvite: true,
        organizationHooks: {
          beforeCreateOrganization: ({ organization: input }) => {
            if (!createOrgSchema.safeParse(input).success) {
              throw new APIError('BAD_REQUEST', { message: 'Invalid organization' });
            }
            return Promise.resolve();
          },
          beforeUpdateOrganization: ({ organization: input }) => {
            if (!createOrgSchema.partial().safeParse(input).success) {
              throw new APIError('BAD_REQUEST', { message: 'Invalid organization' });
            }
            return Promise.resolve();
          },
          afterCreateInvitation: async ({ invitation }) => {
            const send = takeInvitationSend(invitation.id);
            if (!send) {
              return;
            }
            try {
              await send;
            } catch {
              throw new APIError('BAD_GATEWAY', {
                code: 'INVITATION_EMAIL_FAILED',
                message: 'The invitation was created but the email could not be sent.',
              });
            }
          },
          beforeCreateInvitation: async ({ invitation, inviter, organization: org }) => {
            const found = await findMembership(database, inviter.id, org.slug);
            const role = String(invitation.role);
            if (!found || !assignableRoles(found.member.role).some((allowed) => allowed === role)) {
              throw new APIError('FORBIDDEN', { message: 'You cannot invite with this role' });
            }
          },
        },
      }),
      magicLink({
        // seconds
        expiresIn: 60 * 5,
        sendMagicLink: ({ email, url }, request) => {
          if (!Env.AUTH_MAGIC_LINK_ENABLED) {
            return;
          }

          runInBackground(async () => {
            const decision = await decideMagicLink(database, {
              email,
              allowSignUp: Env.AUTH_ALLOW_SIGNUP_VIA_MAGIC_LINK,
            });
            if (decision !== 'send') {
              getLogger('security').info('Magic link not sent: {decision}', { decision });
              return;
            }
            await sendMagicLinkEmail({ email, url, request: request?.request });
          });
        },
      }),
      passkey(
        buildPasskeyConfig({
          appUrl: Env.NEXT_PUBLIC_APP_URL,
          appName: Env.NEXT_PUBLIC_APP_NAME,
          rpId: Env.PASSKEY_RP_ID,
          rpName: Env.PASSKEY_RP_NAME,
        }),
      ),
      admin({
        defaultRole: 'user',
        adminRoles: ['admin'],
        impersonationSessionDuration: 60 * 60,
      }),
      nextCookies(),
    ],
    rateLimit: {
      ...AUTH_RATE_LIMIT_DEFAULT,
      customRules: { ...AUTH_RATE_LIMIT_RULES },
      enabled: Env.AUTH_RATE_LIMIT === 'on',
      storage: 'database',
    },
    secret: Env.BETTER_AUTH_SECRET,
    session: {
      cookieCache: { enabled: true, maxAge: 60 * 5 },
      // 7 days
      expiresIn: 60 * 60 * 24 * 7,
      // "fresh" for 10 minutes → sensitive actions need recent sign-in
      freshAge: SESSION_FRESH_SECONDS,
      // refresh the expiry once a day,
      updateAge: 60 * 60 * 24,
    },

    trustedOrigins: buildTrustedOrigins(Env.NEXT_PUBLIC_APP_URL, enabledProviderIds),
    user: {
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: (
          { user, newEmail, url }: AuthEmailData & { newEmail: string },
          request?: Request,
        ) => {
          runInBackground(() => sendChangeEmailEmail({ newEmail, request, url, user }));
          return Promise.resolve();
        },
      },
      deleteUser: {
        enabled: true,
        beforeDelete: async (target) => {
          const blockingOrganizations = await findBlockingOrganizations(database, target.id);
          if (blockingOrganizations.length > 0) {
            throw new APIError('BAD_REQUEST', {
              code: 'SOLE_OWNER',
              message: 'Transfer ownership of your organizations before deleting your account.',
            });
          }
          await deleteSoleMemberOrganizations(database, target.id);
        },
      },
    },

    socialProviders: buildSocialProviders(Env),
  });
}

export const auth = createAuth(db);
export type Auth = typeof auth;
