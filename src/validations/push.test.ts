import { describe, expect, it } from 'vitest';

import { pushSubscriptionSchema } from './push';

const keys = { auth: 'a', p256dh: 'b' };
const parse = (endpoint: string) => pushSubscriptionSchema.safeParse({ endpoint, keys }).success;

describe('push endpoint allowlist', () => {
  it('accepts the browser push services', () => {
    expect(parse('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
    expect(parse('https://updates.push.services.mozilla.com/wpush/v2/abc')).toBe(true);
    expect(parse('https://web.push.apple.com/abc')).toBe(true);
  });

  it('rejects internal hosts, ports, http and look-alike domains', () => {
    expect(parse('https://10.0.0.5/x')).toBe(false);
    expect(parse('https://fcm.googleapis.com:8443/x')).toBe(false);
    expect(parse('http://fcm.googleapis.com/x')).toBe(false);
    expect(parse('https://fcm.googleapis.com.evil.test/x')).toBe(false);
  });
});
