import { useTranslations } from 'next-intl';

import { CookieSettingsButton } from '@/components/consent/cookie-settings-button';
import { Logo } from '@/components/layout/logo';
import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';

const CURRENT_YEAR = new Date().getFullYear();

const SiteFooter = () => {
  const t = useTranslations();
  return (
    <footer className="bg-sidebar">
      <div aria-hidden className="neon-divider" />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-8">
        <Link href="/" className="inline-flex">
          <Logo tagline />
        </Link>
        <nav
          aria-label={t('footer.product')}
          className="text-muted-foreground flex flex-wrap gap-6 text-sm"
        >
          <Link href="/pricing" className="hover:text-foreground">
            {t('nav.pricing')}
          </Link>
          <Link href="/about" className="hover:text-foreground">
            {t('nav.about')}
          </Link>
          <Link href="/contact" className="hover:text-foreground">
            {t('nav.contact')}
          </Link>
        </nav>
      </div>
      <div className="border-border mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 border-t px-4 py-5 text-sm">
        <span data-visual-mask className="text-muted-foreground">
          © {CURRENT_YEAR} {brand.name}. {t('footer.rights')}
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <nav aria-label={t('footer.legal')} className="flex flex-wrap gap-4">
            <Link href="/terms">{t('footer.terms')}</Link>
            <Link href="/privacy">{t('footer.privacy')}</Link>
            <Link href="/cookies">{t('footer.cookies')}</Link>
          </nav>
          <CookieSettingsButton className="text-muted-foreground hover:text-foreground underline" />
        </div>
      </div>
    </footer>
  );
};

export { SiteFooter };
