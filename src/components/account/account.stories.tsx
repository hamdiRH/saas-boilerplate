import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';

import { BackupCodes } from '@/components/account/backup-codes';
import { SecurityScore } from '@/components/account/security-score';

const meta = { title: 'Account/Security', component: SecurityScore } satisfies Meta<
  typeof SecurityScore
>;
export default meta;
type Story = StoryObj<typeof meta>;

function BackupCodesDemo() {
  const [isDone, setIsDone] = useState(false);

  if (isDone) {
    return <output>Backup codes saved.</output>;
  }

  return (
    <div className="w-96">
      <BackupCodes
        onDone={() => setIsDone(true)}
        codes={[
          'a1b2c-d3e4f',
          'g5h6i-j7k8l',
          'm9n0o-p1q2r',
          's3t4u-v5w6x',
          'y7z8a-b9c0d',
          'e1f2g-h3i4j',
        ]}
      />
    </div>
  );
}

export const ScoreOneOfThree: Story = {
  args: { emailVerified: true, twoFactorEnabled: false, passkeyCount: 0 },
};
export const ScoreTwoOfThree: Story = {
  args: { emailVerified: true, twoFactorEnabled: true, passkeyCount: 0 },
};
export const ScoreAll: Story = {
  args: { emailVerified: true, twoFactorEnabled: true, passkeyCount: 2 },
};

export const BackupCodesList: Story = {
  args: { emailVerified: true, twoFactorEnabled: false, passkeyCount: 0 },
  render: () => <BackupCodesDemo />,
};
