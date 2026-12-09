'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LOCALE_COOKIE, LOCALE_LABELS, LOCALES, type Locale } from '@/i18n/config';
import { useI18n } from '@/i18n/I18nProvider';

/** Swaps the language part of the current address: /ka/play <-> /en/play. */
function swapLocale(pathname: string, locale: Locale): string {
  const rest = pathname.replace(/^\/(ka|en)(?=\/|$)/, '');
  return `/${locale}${rest}`;
}

/** Remembers the choice for a year, so /play opens in this language next time. */
function remember(locale: Locale) {
  // biome-ignore lint/suspicious/noDocumentCookie: a plain cookie is enough for one preference
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function LanguageSwitch() {
  const { locale, dict } = useI18n();
  const pathname = usePathname();
  return (
    <nav
      aria-label={dict.nav.language}
      className="flex rounded-md border-2 border-ink bg-card p-0.5 shadow-pop-sm"
    >
      {LOCALES.map((l) => {
        const active = l === locale;
        return (
          <Link
            key={l}
            href={swapLocale(pathname, l)}
            hrefLang={l}
            lang={l}
            aria-current={active ? 'true' : undefined}
            title={LOCALE_LABELS[l].name}
            onClick={() => remember(l)}
            className={`rounded-sm px-2 py-1 font-ui text-[11px] font-semibold ${active ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'}`}
          >
            {LOCALE_LABELS[l].short}
          </Link>
        );
      })}
    </nav>
  );
}
