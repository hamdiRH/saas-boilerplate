import { useTranslations } from 'next-intl';

import { CookieSettingsButton } from '@/components/consent/cookie-settings-button';

const CURRENT_YEAR = new Date().getFullYear();

const SiteFooter = () => {
  const t = useTranslations();
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm">
        <span data-visual-mask className="text-muted-foreground">
          © {CURRENT_YEAR} {t('common.appName')}. {t('footer.rights')}
        </span>
        <CookieSettingsButton className="text-muted-foreground hover:text-foreground underline" />
      </div>
    </footer>
  );
};

export { SiteFooter };
