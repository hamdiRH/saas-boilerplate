import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { brand } from '@/config/brand';
import { setEmailTransport } from '@/libs/email';
import { MemoryTransport } from '@/libs/email/memory-transport';

import { submitContact } from './contact';

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ headers: () => Promise.resolve(new Headers()) }));

const transport = new MemoryTransport();

beforeEach(() => {
  transport.clear();
  setEmailTransport(transport);
});

afterEach(() => setEmailTransport(undefined));

const valid = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  message: 'Hello, this is a real question.',
};

it('emails the support address with the visitor as reply-to', async () => {
  const result = await submitContact({ ...valid, website: '' });

  expect(result.ok).toBe(true);
  expect(transport.outbox).toHaveLength(1);
  expect(transport.outbox[0]).toMatchObject({
    replyTo: 'ada@example.com',
    tags: { type: 'contact' },
    to: brand.supportEmail,
  });
  expect(transport.outbox[0]?.subject).toContain('Ada Lovelace');
});

it('a filled honeypot looks successful but sends nothing', async () => {
  const result = await submitContact({ ...valid, website: 'https://spam.example' });
  expect(result.ok).toBe(true);
  expect(transport.outbox).toHaveLength(0);
});

it('prevents subject header injection and escapes HTML in the message', async () => {
  await submitContact({
    ...valid,
    name: 'Ada\r\nBcc: victim@example.com',
    message: '<img src=x onerror=alert(1)> hello there',
  });
  const [mail] = transport.outbox;

  expect(mail?.subject).not.toMatch(/[\r\n]/u);
  expect(mail?.html).not.toContain('<img');
  expect(mail?.html).toContain('&lt;img');
});

it('still validates input on the server', async () => {
  expect(await submitContact({ ...valid, email: 'nope' })).toMatchObject({
    ok: false,
    error: { code: 'VALIDATION_ERROR' },
  });
});
