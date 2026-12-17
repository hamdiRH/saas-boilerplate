import { useTranslations } from 'next-intl';

import { CookieSettingsButton } from '@/components/consent/cookie-settings-button';
import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';

const CURRENT_YEAR = new Date().getFullYear();

const SiteFooter = () => {
  const t = useTranslations();
  return (
    <footer className="bg-sidebar border-t">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm">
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
