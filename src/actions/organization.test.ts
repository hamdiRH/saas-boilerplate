import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthorizationError, ReauthRequiredError } from '@/libs/errors';

import { deleteOrganization } from './organization';

const {
  audit,
  deleteOrganizationApi,
  getSessionOrThrow,
  headers,
  requireFreshSession,
  requirePermission,
} = vi.hoisted(() => ({
  audit: vi.fn(),
  deleteOrganizationApi: vi.fn(),
  getSessionOrThrow: vi.fn(),
  headers: vi.fn(),
  requireFreshSession: vi.fn(),
  requirePermission: vi.fn(),
}));

vi.mock('next/headers', () => ({ headers }));
vi.mock('@/data/authz', () => ({
  getOrgMembershipOrThrow: vi.fn(),
  requirePermission,
  withOrgPermission: () => () => Promise.resolve({}),
}));
vi.mock('@/data/session', () => ({ getSessionOrThrow, requireFreshSession }));
vi.mock('@/data/audit', () => ({ audit }));
vi.mock('@/libs/auth', () => ({
  auth: { api: { deleteOrganization: deleteOrganizationApi } },
}));

describe('deleteOrganization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSessionOrThrow.mockResolvedValue({});
    requireFreshSession.mockResolvedValue({});
    audit.mockResolvedValue(undefined);
    headers.mockResolvedValue(new Headers());
    requirePermission.mockResolvedValue({
      org: { id: 'org-id', name: 'Acme Inc.', slug: 'acme' },
    });
    deleteOrganizationApi.mockResolvedValue({ success: true });
  });

  it('requires a fresh session before authorization and deletion', async () => {
    requireFreshSession.mockRejectedValue(new ReauthRequiredError());

    const result = await deleteOrganization({ orgSlug: 'acme', confirm: 'Acme Inc.' });

    expect(result).toMatchObject({ error: { code: 'REAUTH_REQUIRED' }, ok: false });
    expect(requirePermission).not.toHaveBeenCalled();
    expect(deleteOrganizationApi).not.toHaveBeenCalled();
  });

  it('requires delete permission before calling Better Auth', async () => {
    requirePermission.mockRejectedValue(new AuthorizationError());

    const result = await deleteOrganization({ orgSlug: 'acme', confirm: 'Acme Inc.' });

    expect(requirePermission).toHaveBeenCalledWith('acme', { organization: ['delete'] });
    expect(result).toMatchObject({ error: { code: 'FORBIDDEN' }, ok: false });
    expect(deleteOrganizationApi).not.toHaveBeenCalled();
  });

  it('rejects a mismatched confirmation on the server', async () => {
    const result = await deleteOrganization({ orgSlug: 'acme', confirm: 'Other organization' });

    expect(result).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        fieldErrors: { confirm: ['validation.confirmPhrase'] },
      },
      ok: false,
    });
    expect(deleteOrganizationApi).not.toHaveBeenCalled();
  });

  it('deletes only after the organization name is confirmed', async () => {
    const result = await deleteOrganization({ orgSlug: 'acme', confirm: ' Acme Inc. ' });

    expect(result).toEqual({ data: { deleted: true }, ok: true });
    expect(deleteOrganizationApi).toHaveBeenCalledWith({
      body: { organizationId: 'org-id' },
      headers: expect.any(Headers),
    });
    expect(audit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: 'org.delete',
        organizationId: 'org-id',
        targetId: 'org-id',
      }),
    );
  });
});
