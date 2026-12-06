import { DirectionProvider } from '@radix-ui/react-direction';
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

const withDirection: Decorator = (Story, context) => {
  const dir = context.globals.direction === 'rtl' ? 'rtl' : 'ltr';
  document.documentElement.dir = dir;
  return (
    <DirectionProvider dir={dir}>
      <Story />
    </DirectionProvider>
  );
};

const withAccent: Decorator = (Story, context) => {
  const { accent } = context.globals;
  if (accent === 'blue' || accent === 'green') {
    document.documentElement.dataset.accent = accent;
  } else {
    delete document.documentElement.dataset.accent;
  }
  return <Story />;
};

const preview: Preview = {
  decorators: [
    withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light' }),
    withIntl,
    withDirection,
    withAccent,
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
    direction: {
      description: 'Text direction',
      toolbar: {
        title: 'Direction',
        icon: 'transfer',
        items: [
          { value: 'ltr', title: 'Left to right' },
          { value: 'rtl', title: 'Right to left' },
        ],
        dynamicTitle: true,
      },
    },
    accent: {
      description: 'Accent colour',
      toolbar: {
        title: 'Accent',
        icon: 'paintbrush',
        items: [
          { value: 'neutral', title: 'Neutral' },
          { value: 'blue', title: 'Blue' },
          { value: 'green', title: 'Green' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { accent: 'neutral', direction: 'ltr', locale: 'en' },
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
