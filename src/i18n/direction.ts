const RTL_LOCALES = new Set(['ar', 'he', 'fa', 'ur']);

export function getDirection(locale: string): 'ltr' | 'rtl' {
  const language = locale.split('-')[0]?.toLowerCase() ?? '';
  return RTL_LOCALES.has(language) ? 'rtl' : 'ltr';
}
