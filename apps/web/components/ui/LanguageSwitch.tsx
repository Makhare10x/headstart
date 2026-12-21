'use client';

import { useLocale, useTranslations } from 'next-intl';
import { LOCALE_LABELS, LOCALES } from '@/i18n/config';
import { Link, usePathname } from '@/i18n/navigation';

/**
 * Links to this page in every language: /ka/play <-> /en/play. next-intl's `Link` also stores
 * the choice in the `hs-lang` cookie, so /play opens in this language next time.
 */
export function LanguageSwitch() {
  const locale = useLocale();
  const t = useTranslations('nav');
  const pathname = usePathname();
  return (
    <nav
      aria-label={t('language')}
      className="flex rounded-md border-2 border-ink bg-card p-0.5 shadow-pop-sm"
    >
      {LOCALES.map((l) => {
        const active = l === locale;
        return (
          <Link
            key={l}
            href={pathname}
            locale={l}
            hrefLang={l}
            lang={l}
            aria-current={active ? 'true' : undefined}
            title={LOCALE_LABELS[l].name}
            className={`rounded-sm px-2 py-1 font-ui text-[11px] font-semibold ${active ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'}`}
          >
            {LOCALE_LABELS[l].short}
          </Link>
        );
      })}
    </nav>
  );
}
