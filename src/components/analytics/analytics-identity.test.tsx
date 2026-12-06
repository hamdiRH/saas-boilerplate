import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';

import { AnalyticsIdentity } from './analytics-identity';

const analytics = vi.hoisted(() => ({
  identifyUser: vi.fn(),
  groupOrganization: vi.fn(),
}));

vi.mock('@/libs/analytics/client', () => analytics);
vi.mock('@/components/analytics/analytics-provider', () => ({
  useAnalyticsReady: () => true,
}));

test('identifies only with internal user and organization ids', async () => {
  await render(<AnalyticsIdentity userId="user_123" orgId="org_456" />);

  await vi.waitFor(() => {
    expect(analytics.identifyUser).toHaveBeenCalledWith('user_123');
    expect(analytics.groupOrganization).toHaveBeenCalledWith('org_456');
  });
});
