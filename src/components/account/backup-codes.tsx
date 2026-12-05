'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { notify } from '@/libs/notify';
import { downloadTextFile } from '@/utils/download';

export function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const t = useTranslations('security.mfa');
  const [saved, setSaved] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(codes.join('\n'));
    notify.success(t('copied'));
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-medium">{t('backupTitle')}</h3>
        <p className="text-muted-foreground text-sm">{t('backupDescription')}</p>
      </div>

      <ul
        className="bg-muted grid grid-cols-2 gap-2 rounded-md p-4 font-mono text-sm"
        aria-label={t('backupTitle')}
      >
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>

      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={copy}>
          {t('copy')}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => downloadTextFile('backup-codes.txt', codes.join('\n'))}
        >
          {t('download')}
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="codes-saved"
          checked={saved}
          onCheckedChange={(value) => setSaved(value === true)}
        />
        <Label htmlFor="codes-saved">{t('saved')}</Label>
      </div>

      <Button type="button" disabled={!saved} onClick={onDone}>
        {t('done')}
      </Button>
    </div>
  );
}
