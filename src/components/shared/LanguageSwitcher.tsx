'use client';

import React, { useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

interface LanguageSwitcherProps {
  className?: string;
}

/**
 * Fluid pill-style locale switcher (`BN` <-> `EN`) for the navbar.
 */
export default function LanguageSwitcher({ className = '' }: LanguageSwitcherProps) {
  const locale = useLocale();
  const t = useTranslations('nav');
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const isEnglish = locale === 'en';

  const switchTo = (nextLocale: 'bn' | 'en') => {
    if (nextLocale === locale || isPending) return;
    document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    window.dispatchEvent(new CustomEvent('chakri-locale-change', { detail: nextLocale }));
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <div
      role="group"
      aria-label={t('switchLanguage')}
      className={`relative inline-grid grid-cols-2 items-center rounded-[8px] border border-slate-200 bg-slate-100/90 p-0.5 text-[11px] font-bold select-none ${
        isPending ? 'opacity-70 pointer-events-none' : ''
      } ${className}`}
    >
      {/* Fluid sliding active pill */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-[6px] bg-emerald-700 shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isEnglish ? 'translate-x-full' : 'translate-x-0'
        }`}
      />

      <button
        type="button"
        onClick={() => switchTo('bn')}
        aria-pressed={!isEnglish}
        className={`relative z-10 min-w-[34px] px-2 py-1 rounded-[6px] text-center transition-colors duration-200 cursor-pointer ${
          !isEnglish ? 'text-white' : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        BN
      </button>
      <button
        type="button"
        onClick={() => switchTo('en')}
        aria-pressed={isEnglish}
        className={`relative z-10 min-w-[34px] px-2 py-1 rounded-[6px] text-center transition-colors duration-200 cursor-pointer ${
          isEnglish ? 'text-white' : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        EN
      </button>
    </div>
  );
}
