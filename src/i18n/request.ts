import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';

const SUPPORTED_LOCALES = ['bn', 'en'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('NEXT_LOCALE')?.value;
  const locale: AppLocale = SUPPORTED_LOCALES.includes(rawLocale as AppLocale)
    ? (rawLocale as AppLocale)
    : 'bn';

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
