import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import './globals.css';
import { LOCALE_COOKIE, isLocale, localeFromAcceptLanguage, type Locale } from '@/i18n/config';
import { LocaleProvider } from '@/i18n/locale-provider';
import { getDictionary } from '@/i18n/dictionaries';

async function resolveLocale(): Promise<Locale> {
  const cookieLocale = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(cookieLocale) ? cookieLocale : localeFromAcceptLanguage((await headers()).get('accept-language'));
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveLocale();
  const dictionary = getDictionary(locale);
  return {
    title: `MyPlan - ${dictionary['metadata.title']}`,
    description: dictionary['metadata.description'],
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await resolveLocale();

  return (
    <html lang={locale}>
      <body>
        <LocaleProvider initialLocale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
