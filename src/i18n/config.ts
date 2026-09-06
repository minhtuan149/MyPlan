export const LOCALE_COOKIE = 'myplan_locale';
export const locales = ['en', 'vi'] as const;
export type Locale = (typeof locales)[number];

export function isLocale(value: string | undefined | null): value is Locale {
  return value === 'en' || value === 'vi';
}

export function localeFromAcceptLanguage(value: string | null): Locale {
  return value?.toLowerCase().split(',')[0].startsWith('vi') ? 'vi' : 'en';
}
