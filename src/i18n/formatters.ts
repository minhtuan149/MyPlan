import type { Locale } from './config';

export function formatDate(value: string | Date, locale: Locale, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', options || {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));
}
