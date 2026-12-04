import { AsyncLocalStorage } from 'node:async_hooks';

import { configureSync, getLogger, resetSync } from '@logtape/logtape';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthorizationError, NotFoundError } from '@/libs/errors';

import {
  getOrgMembershipOrThrow,
  requireOrgMember,
  requirePagePermission,
  requirePermission,
  withOrgPermission,
} from './authz';

const sessionMock = vi.hoisted(() => vi.fn());
const membershipMock = vi.hoisted(() => vi.fn());
const contextRecords: Record<string, unknown>[] = [];

vi.mock('@/data/session', () => ({
  getSessionOrThrow: sessionMock,
  requireSession: sessionMock,
}));
vi.mock('@/data/org-queries', () => ({ findMembership: membershipMock }));
vi.mock('@/db/client', () => ({ db: {} }));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/i18n/navigation', () => ({
  redirect: (target: unknown) => {
    throw new Error(`REDIRECT:${JSON.stringify(target)}`);
  },
}));
vi.mock('next-intl/server', () => ({ getLocale: () => Promise.resolve('en') }));

const session = { user: { id: 'u1' }, session: { id: 's1' } };
const as = (role: string) => ({
  org: { id: 'o1', name: 'Acme', slug: 'acme' },
  member: { id: 'm1', role },
});

beforeEach(() => {
  sessionMock.mockReset().mockResolvedValue(session);
  membershipMock.mockReset();
  contextRecords.length = 0;
  configureSync({
    reset: true,
    contextLocalStorage: new AsyncLocalStorage<Record<string, unknown>>(),
    sinks: {
      records: (record) => {
        contextRecords.push(record.properties);
      },
    },
    loggers: [
      { category: ['authz-test'], sinks: ['records'] },
      { category: ['logtape', 'meta'], lowestLevel: 'fatal', sinks: [] },
    ],
  });
});

afterEach(() => resetSync());

describe('action authorization helpers', () => {
  it('treats a non-member as not found', async () => {
    membershipMock.mockResolvedValue(undefined);
    await expect(getOrgMembershipOrThrow('acme')).rejects.toBeInstanceOf(NotFoundError);
    await expect(requirePermission('acme', { project: ['read'] })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('forbids members without permission and allows owners', async () => {
    membershipMock.mockResolvedValue(as('member'));
    await expect(requirePermission('acme', { project: ['delete'] })).rejects.toBeInstanceOf(
      AuthorizationError,
    );

    membershipMock.mockResolvedValue(as('owner'));
    await expect(requirePermission('acme', { project: ['delete'] })).resolves.toMatchObject({
      org: { id: 'o1' },
    });
  });

  it('reads the role from membership on every call', async () => {
    membershipMock.mockResolvedValueOnce(as('admin')).mockResolvedValueOnce(as('member'));
    await expect(requirePermission('acme', { organization: ['update'] })).resolves.toBeDefined();
    await expect(requirePermission('acme', { organization: ['update'] })).rejects.toBeInstanceOf(
      AuthorizationError,
    );
  });

  it('does not run a protected handler without permission', async () => {
    membershipMock.mockResolvedValue(as('member'));
    const handler = vi.fn(async () => {
      await Promise.resolve();
      getLogger(['authz-test']).info('authorized action');
      return 'ran';
    });
    await expect(
      withOrgPermission({ project: ['delete'] }, handler)({ orgSlug: 'acme' }),
    ).rejects.toBeInstanceOf(AuthorizationError);
    expect(handler).not.toHaveBeenCalled();

    membershipMock.mockResolvedValue(as('owner'));
    await expect(
      withOrgPermission({ project: ['delete'] }, handler)({ orgSlug: 'acme' }),
    ).resolves.toBe('ran');
    expect(contextRecords[0]).toMatchObject({ orgId: 'o1', userId: 'u1' });
  });
});

describe('page authorization helpers', () => {
  it('returns a 404 for non-members', async () => {
    membershipMock.mockResolvedValue(undefined);
    await expect(requireOrgMember('acme')).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('redirects members without permission to the organization overview', async () => {
    membershipMock.mockResolvedValue(as('member'));
    await expect(requirePagePermission('acme', { organization: ['update'] })).rejects.toThrow(
      'REDIRECT:{"href":"/dashboard/acme","locale":"en"}',
    );
  });
});
