import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { vi } from 'vitest';

export const router = {
  back: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  replace: vi.fn(),
};

export const navigationModule = {
  Link: ({
    href,
    children,
    ...rest
  }: { href: string; children: ReactNode } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  getPathname: ({ href, locale }: { href: string; locale?: string }) =>
    locale && locale !== 'en' ? `/${locale}${href}` : href,
  redirect: vi.fn(),
  usePathname: () => '/',
  useRouter: () => router,
};

export function resetRouter() {
  router.back.mockReset();
  router.push.mockReset();
  router.refresh.mockReset();
  router.replace.mockReset();
}
