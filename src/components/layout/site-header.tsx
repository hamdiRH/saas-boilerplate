import type { Route } from 'next';
import { useTranslations } from 'next-intl';

import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { Logo } from '@/components/layout/logo';
import { MobileNav } from '@/components/layout/mobile-nav';
import type { NavLink } from '@/components/layout/mobile-nav';
import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';

import { ThemeToggle } from './theme-toggle';

const SiteHeader = () => {
  const t = useTranslations();
  const links: readonly NavLink[] = [
    { href: '/', label: t('nav.home') },
    { href: '/#features', label: t('nav.features') },
    { href: '/pricing', label: t('nav.pricing') },
    { href: '/about', label: t('nav.about') },
    { href: '/contact', label: t('nav.contact') },
  ];
  return (
    <header className="bg-background/80 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="inline-flex">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-6 text-sm md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href as Route}
              className="text-muted-foreground hover:text-foreground font-medium transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LocaleSwitcher />
          <ThemeToggle />
          {/* Links styled as buttons: a <button> must never wrap an <a>. */}
          <Link
            href="/sign-in"
            prefetch={false}
            className={buttonVariants({ size: 'sm', variant: 'ghost' })}
          >
            {t('nav.signIn')}
          </Link>
          <Link
            href="/sign-up"
            prefetch={false}
            className={`${buttonVariants({ size: 'sm' })} max-sm:hidden`}
          >
            {t('nav.getStarted')}
          </Link>
          <MobileNav links={links} />
        </div>
      </div>
    </header>
  );
};

export { SiteHeader };
