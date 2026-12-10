'use client';

import React, { useEffect, useState } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import bnMessages from '../../../messages/bn.json';
import enMessages from '../../../messages/en.json';

type SupportedLocale = 'bn' | 'en';

const MESSAGES: Record<SupportedLocale, any> = {
  bn: bnMessages,
  en: enMessages,
};

function readLocaleCookie(): SupportedLocale {
  if (typeof document === 'undefined') return 'bn';
  const match = document.cookie.match(/(?:^|;\s*)NEXT_LOCALE=(bn|en)\b/);
  return (match?.[1] as SupportedLocale) || 'bn';
}

export default function IntlClientWrapper({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<SupportedLocale>('bn');

  useEffect(() => {
    setLocale(readLocaleCookie());
    const onLocaleChange = (e: Event) => {
      const next = (e as CustomEvent<SupportedLocale>).detail;
      if (next === 'bn' || next === 'en') {
        setLocale(next);
      } else {
        setLocale(readLocaleCookie());
      }
    };
    window.addEventListener('chakri-locale-change', onLocaleChange);
    return () => window.removeEventListener('chakri-locale-change', onLocaleChange);
  }, []);

  return (
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
      {children}
    </NextIntlClientProvider>
  );
}
