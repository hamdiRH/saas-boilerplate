import arcjet, { detectBot, shield, slidingWindow, validateEmail } from '@arcjet/next';

import type { DecisionLike, Verdict } from '@/libs/arcjet-decision';
import { interpretDecision, wouldHaveDenied } from '@/libs/arcjet-decision';
import { classifyRoute, kindsWithEmail } from '@/libs/arcjet-routes';
import type { RouteKind } from '@/libs/arcjet-routes';
import { Env } from '@/libs/env';
import { getLogger } from '@/libs/logger';
import { readEmail } from '@/libs/request-body';

export interface ProtectClient {
  protect: (request: Request) => Promise<DecisionLike>;
}

export interface EmailProtectClient {
  protect: (
    request: Request,
    options: { email: string; userEmail: string },
  ) => Promise<DecisionLike>;
}

export interface Clients {
  general?: ProtectClient;
  auth?: ProtectClient;
  contact?: ProtectClient;
  email?: EmailProtectClient;
}

interface Input {
  request: Request;
  pathname: string;
  email?: string | undefined;
}

const ALLOWED: Verdict = { allowed: true };

async function evaluateClient(
  protect: (() => Promise<DecisionLike>) | undefined,
  pathname: string,
  kind: RouteKind,
): Promise<Verdict> {
  if (!protect) {
    return ALLOWED;
  }

  const log = getLogger('security');
  try {
    const decision = await protect();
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
  let requestClient: ProtectClient | undefined;
  if (kind === 'page') {
    requestClient = clients.general;
  } else if (kind === 'contact') {
    requestClient = clients.contact ?? clients.general;
  } else {
    requestClient = clients.auth ?? clients.general;
  }
  const generalVerdict = await evaluateClient(
    requestClient ? () => requestClient.protect(request) : undefined,
    pathname,
    kind,
  );
  if (!generalVerdict.allowed) {
    return generalVerdict;
  }

  if (email && kindsWithEmail.includes(kind)) {
    const emailClient = clients.email;
    const emailVerdict = await evaluateClient(
      emailClient ? () => emailClient.protect(request, { email, userEmail: email }) : undefined,
      pathname,
      kind,
    );
    if (!emailVerdict.allowed) {
      return emailVerdict;
    }
  }

  return ALLOWED;
}

const mode = Env.ARCJET_MODE ?? (Env.NODE_ENV === 'production' ? 'LIVE' : 'DRY_RUN');

const createBaseRules = () => [
  shield({ mode }),
  detectBot({
    mode,
    allow: ['CATEGORY:SEARCH_ENGINE', 'CATEGORY:PREVIEW', 'CATEGORY:MONITOR'],
  }),
];

const general: ProtectClient | undefined = Env.ARCJET_KEY
  ? arcjet({
      key: Env.ARCJET_KEY,
      characteristics: ['ip.src'],
      rules: createBaseRules(),
    })
  : undefined;

const auth: ProtectClient | undefined = Env.ARCJET_KEY
  ? arcjet({
      key: Env.ARCJET_KEY,
      characteristics: ['ip.src'],
      rules: [...createBaseRules(), slidingWindow({ mode, interval: '1m', max: 60 })],
    })
  : undefined;

const contact: ProtectClient | undefined = Env.ARCJET_KEY
  ? arcjet({
      key: Env.ARCJET_KEY,
      characteristics: ['ip.src'],
      rules: [...createBaseRules(), slidingWindow({ mode, interval: '1h', max: 5 })],
    })
  : undefined;

const email: EmailProtectClient | undefined = Env.ARCJET_KEY
  ? arcjet({
      key: Env.ARCJET_KEY,
      characteristics: ['userEmail'],
      rules: [
        validateEmail({ mode, deny: ['DISPOSABLE', 'INVALID', 'NO_MX_RECORDS'] }),
        slidingWindow({ mode, interval: '1h', max: 5 }),
      ],
    })
  : undefined;

export async function protectRequest(
  request: Request,
  { pathname }: Omit<Input, 'request' | 'email'>,
): Promise<Verdict> {
  const kind = classifyRoute(pathname, request.method);
  const requestVerdict = await evaluate({ general, auth, contact }, { request, pathname }, kind);
  if (!requestVerdict.allowed || !Env.ARCJET_KEY || !kindsWithEmail.includes(kind)) {
    return requestVerdict;
  }

  const address = await readEmail(request);
  if (!address) {
    return requestVerdict;
  }

  return evaluate({ email }, { request, pathname, email: address }, kind);
}
