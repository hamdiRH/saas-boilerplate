import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { render } from 'vitest-browser-react';

import enMessages from '@/locales/en.json';
import frMessages from '@/locales/fr.json';

export function renderWithIntl(ui: ReactNode, { locale = 'en' }: { locale?: 'en' | 'fr' } = {}) {
  const messages = locale === 'fr' ? frMessages : enMessages;

  return render(ui, {
    wrapper: ({ children }) => (
      <NextIntlClientProvider locale={locale} messages={messages}>
        {children}
      </NextIntlClientProvider>
    ),
  });
}
