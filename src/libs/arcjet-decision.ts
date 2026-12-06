type DenyReason = 'rate_limit' | 'bot' | 'shield' | 'email' | 'other';

export type Verdict =
  | { allowed: true }
  | { allowed: false; reason: DenyReason; status: 400 | 403 | 429 };

export interface DecisionLike {
  isDenied: () => boolean;
  reason: {
    isRateLimit: () => boolean;
    isBot: () => boolean;
    isShield: () => boolean;
    isEmail: () => boolean;
  };
  results?: { state?: string; conclusion?: string }[];
}

const STATUS: Record<DenyReason, 400 | 403 | 429> = {
  rate_limit: 429,
  bot: 403,
  shield: 403,
  email: 400,
  other: 403,
};

export function interpretDecision(decision: DecisionLike): Verdict {
  if (!decision.isDenied()) {
    return { allowed: true };
  }

  let reason: DenyReason = 'other';
  if (decision.reason.isRateLimit()) {
    reason = 'rate_limit';
  } else if (decision.reason.isBot()) {
    reason = 'bot';
  } else if (decision.reason.isShield()) {
    reason = 'shield';
  } else if (decision.reason.isEmail()) {
    reason = 'email';
  }

  return { allowed: false, reason, status: STATUS[reason] };
}

export function wouldHaveDenied(decision: DecisionLike): boolean {
  return (
    decision.results?.some(
      (result) => result.state === 'DRY_RUN' && result.conclusion === 'DENY',
    ) ?? false
  );
}
