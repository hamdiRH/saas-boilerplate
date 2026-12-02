import { withThemeByClassName } from '@storybook/addon-themes';
import type { Decorator, Preview } from '@storybook/nextjs-vite';
import { NextIntlClientProvider } from 'next-intl';

import en from '../src/locales/en.json';
import fr from '../src/locales/fr.json';

import '../src/styles/global.css';

const messages = { en, fr } as const;

const withIntl: Decorator = (Story, context) => {
  const locale = context.globals.locale === 'fr' ? 'fr' : 'en';
  return (
    <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="UTC">
      <Story />
    </NextIntlClientProvider>
  );
};

const preview: Preview = {
  decorators: [
    withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light' }),
    withIntl,
  ],
  globalTypes: {
    locale: {
      description: 'Language',
      toolbar: {
        title: 'Language',
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'fr', title: 'Français' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { locale: 'en' },
  parameters: {
    layout: 'centered',
    nextjs: { appDirectory: true },
    controls: {
      matchers: { color: /(?:background|color)$/iu, date: /Date$/iu },
    },
    a11y: { test: 'error' },
  },
};

export default preview;
