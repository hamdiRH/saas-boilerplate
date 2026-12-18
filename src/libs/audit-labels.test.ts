import { describe, expect, it } from 'vitest';

import en from '@/locales/en.json';

import { auditLabelKey } from './audit-labels';

describe('auditLabelKey', () => {
  it('maps known actions to translation keys that exist', () => {
    const key = auditLabelKey('org.ownership_transfer');
    expect(key).toBe('orgOwnershipTransfer');
    expect(en.audit.actions[key as keyof typeof en.audit.actions]).toBeTruthy();
  });

  it('returns null for unknown actions so callers can show the raw value', () => {
    expect(auditLabelKey('something.else')).toBeNull();
  });
});
