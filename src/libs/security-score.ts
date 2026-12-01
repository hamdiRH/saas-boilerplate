interface Input {
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  passkeyCount: number;
}

interface ScoreItem {
  key: 'emailVerified' | 'twoFactor' | 'passkey';
  done: boolean;
}

/** Counts only protections that really reduce risk. */
export function computeSecurityScore({ emailVerified, twoFactorEnabled, passkeyCount }: Input) {
  const items: ScoreItem[] = [
    { key: 'emailVerified', done: emailVerified },
    { key: 'twoFactor', done: twoFactorEnabled },
    { key: 'passkey', done: passkeyCount > 0 },
  ];
  return { items, count: items.filter((item) => item.done).length, total: items.length };
}
