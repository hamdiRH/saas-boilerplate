import { Lock } from 'lucide-react';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { AuthHeader } from '@/components/auth/auth-header';
import { ProviderIcon } from '@/components/auth/provider-icon';
import { SOCIAL_PROVIDER_IDS } from '@/libs/auth-providers';

test('every social provider draws a decorative icon', async () => {
  const screen = await render(
    <div>
      {SOCIAL_PROVIDER_IDS.map((id) => (
        <ProviderIcon key={id} id={id} />
      ))}
    </div>,
  );

  const icons = screen.container.querySelectorAll('svg');
  expect(icons).toHaveLength(SOCIAL_PROVIDER_IDS.length);
  for (const icon of icons) {
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.querySelector('path')).not.toBeNull();
  }
  expect(screen.container.querySelectorAll('svg')[0]?.querySelectorAll('path')).toHaveLength(4);
});

test('auth header exposes the title and description with a decorative icon', async () => {
  const screen = await render(
    <AuthHeader icon={Lock} title="Welcome back" description="Sign in" />,
  );

  await expect.element(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await expect.element(screen.getByText('Sign in')).toBeVisible();
});
