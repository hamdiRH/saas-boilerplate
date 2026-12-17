'use client';

import { Crown, ShieldCheck, UserRound } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { leaveOrganization, removeMember, updateMemberRole } from '@/actions/organization';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRouter } from '@/i18n/navigation';
import { notify } from '@/libs/notify';
import { assignableRoles, canManageTarget, hasRole } from '@/libs/org-members';
import { hasPermission } from '@/libs/permissions';
import type { ActionResult } from '@/utils/action';

interface MemberRow {
  memberId: string;
  name: string;
  email: string;
  role: string;
  joinedAt: string;
}

type MemberAction = () => Promise<ActionResult<unknown>>;

function displayRole(role: string): 'owner' | 'admin' | 'member' {
  if (hasRole(role, 'owner')) {
    return 'owner';
  }
  if (hasRole(role, 'admin')) {
    return 'admin';
  }
  return 'member';
}

const ROLE_BADGE = {
  admin: { icon: ShieldCheck, variant: 'info' },
  member: { icon: UserRound, variant: 'secondary' },
  owner: { icon: Crown, variant: 'default' },
} as const;

function initials(name: string) {
  return name
    .split(/\s+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function MemberIdentity({
  email,
  name,
  youLabel,
}: {
  email: string;
  name: string;
  youLabel?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="size-9" aria-hidden="true">
        <AvatarFallback variant="brand">{initials(name || email) || '?'}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="font-medium">
          {name || email} {youLabel ? <Badge variant="secondary">{youLabel}</Badge> : null}
        </p>
        <p className="text-muted-foreground text-xs">{email}</p>
      </div>
    </div>
  );
}

export function MembersTable({
  orgSlug,
  members,
  currentMemberId,
  actorRole,
}: {
  orgSlug: string;
  members: MemberRow[];
  currentMemberId: string;
  actorRole: string;
}) {
  const t = useTranslations('org.members');
  const tRoles = useTranslations('org.roles');
  const tAll = useTranslations();
  const format = useFormatter();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const canChangeRoles = hasPermission(actorRole, { member: ['update'] });
  const canRemove = hasPermission(actorRole, { member: ['delete'] });
  const options = assignableRoles(actorRole);

  function run(task: MemberAction, success: string, afterSuccess?: () => void) {
    startTransition(async () => {
      const result = await task();
      if (!result.ok) {
        const key = result.error.messageKey;
        notify.error(tAll.has(key as never) ? tAll(key as never) : tAll('errors.internal'));
        return;
      }
      notify.success(success);
      afterSuccess?.();
      router.refresh();
    });
  }

  return (
    <div className="surface overflow-x-auto rounded-xl">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-muted-foreground text-xs tracking-wide uppercase">
          <tr>
            <th className="p-3 text-start font-medium">{t('name')}</th>
            <th className="p-3 text-start font-medium">{t('role')}</th>
            <th className="p-3 text-start font-medium">{t('joined')}</th>
            <th className="p-3 text-start font-medium">{t('actions')}</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {members.map((row) => {
            const isMe = row.memberId === currentMemberId;
            const manageable = !isMe && canManageTarget(actorRole, row.role);
            const role = displayRole(row.role);
            const ownerRole = hasRole(row.role, 'owner');
            const RoleIcon = ROLE_BADGE[role].icon;

            return (
              <tr key={row.memberId}>
                <td className="p-3">
                  <MemberIdentity
                    name={row.name}
                    email={row.email}
                    youLabel={isMe ? t('you') : undefined}
                  />
                </td>
                <td className="p-3">
                  {canChangeRoles && manageable && !ownerRole ? (
                    <Select
                      value={role}
                      disabled={pending}
                      onValueChange={(value) => {
                        if (!value) {
                          return;
                        }
                        run(
                          () => updateMemberRole({ orgSlug, memberId: row.memberId, role: value }),
                          t('roleUpdated'),
                        );
                      }}
                    >
                      <SelectTrigger
                        className="w-32"
                        aria-label={`${t('role')}: ${row.name || row.email}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {options.map((option) => (
                          <SelectItem key={option} value={option}>
                            {tRoles(option)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant={ROLE_BADGE[role].variant}>
                      <RoleIcon data-icon="inline-start" />
                      {tRoles(role)}
                    </Badge>
                  )}
                </td>
                <td className="text-muted-foreground p-3">
                  {format.dateTime(new Date(row.joinedAt), { dateStyle: 'medium' })}
                </td>
                <td className="p-3 text-end">
                  {isMe && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() =>
                        run(
                          () => leaveOrganization({ orgSlug }),
                          t('left'),
                          () => router.replace('/dashboard'),
                        )
                      }
                    >
                      {t('leave')}
                    </Button>
                  )}
                  {!isMe && canRemove && manageable && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() =>
                        run(() => removeMember({ orgSlug, memberId: row.memberId }), t('removed'))
                      }
                    >
                      {t('remove')}
                    </Button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
