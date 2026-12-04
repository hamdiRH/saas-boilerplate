import arcjet, { detectBot, shield } from '@arcjet/next';

import type { DecisionLike, Verdict } from '@/libs/arcjet-decision';
import { interpretDecision, wouldHaveDenied } from '@/libs/arcjet-decision';
import { classifyRoute, kindsWithEmail } from '@/libs/arcjet-routes';
import type { RouteKind } from '@/libs/arcjet-routes';
import { Env } from '@/libs/env';
import { getLogger } from '@/libs/logger';

export interface ProtectClient {
  protect: (request: Request, options?: Record<string, unknown>) => Promise<DecisionLike>;
}

export interface Clients {
  general?: ProtectClient;
  email?: ProtectClient;
}

interface Input {
  request: Request;
  pathname: string;
  email?: string | undefined;
}

const ALLOWED: Verdict = { allowed: true };

async function evaluateClient(
  client: ProtectClient | undefined,
  request: Request,
  pathname: string,
  kind: RouteKind,
  options?: Record<string, unknown>,
): Promise<Verdict> {
  if (!client) {
    return ALLOWED;
  }

  const log = getLogger('security');
  try {
    const decision = await client.protect(request, options);
    if (wouldHaveDenied(decision)) {
      log.warning('Arcjet DRY_RUN would block {kind} {path}', { kind, path: pathname });
    }

    const verdict = interpretDecision(decision);
    if (!verdict.allowed) {
      log.warning('Arcjet blocked {kind} {path}: {reason}', {
        kind,
        path: pathname,
        reason: verdict.reason,
      });
    }
    return verdict;
  } catch (error) {
    log.error('Arcjet failed — letting the request through', { error });
    return ALLOWED;
  }
}

export async function evaluate(
  clients: Clients,
  { request, pathname, email }: Input,
  kind: RouteKind = classifyRoute(pathname),
): Promise<Verdict> {
  const generalVerdict = await evaluateClient(clients.general, request, pathname, kind);
  if (!generalVerdict.allowed) {
    return generalVerdict;
  }

  if (email && kindsWithEmail.includes(kind)) {
    const emailVerdict = await evaluateClient(clients.email, request, pathname, kind, {
      email,
      userEmail: email,
    });
    if (!emailVerdict.allowed) {
      return emailVerdict;
    }
  }

  return ALLOWED;
}

const mode = Env.ARCJET_MODE ?? (Env.NODE_ENV === 'production' ? 'LIVE' : 'DRY_RUN');

const general: ProtectClient | undefined = Env.ARCJET_KEY
  ? arcjet({
      key: Env.ARCJET_KEY,
      characteristics: ['ip.src'],
      rules: [
        shield({ mode }),
        detectBot({
          mode,
          allow: ['CATEGORY:SEARCH_ENGINE', 'CATEGORY:PREVIEW', 'CATEGORY:MONITOR'],
        }),
      ],
    })
  : undefined;

export function protectRequest(request: Request, input: Omit<Input, 'request'>): Promise<Verdict> {
  return evaluate({ general }, { request, ...input });
}
