import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { Logo } from '@/components/ui/Logo';
import type { Locale } from '@/i18n/config';

/** Logo, links to levels, docs, commands and the sandbox, and the language switch. */
export function DocsHeader({ lang }: { lang: Locale }) {
  const nav = useTranslations('nav');
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <Logo href={`/${lang}`} />
      <nav className="flex flex-wrap items-center gap-2">
        <Link href={`/${lang}/levels`} className="hs-btn px-4 py-2 text-xs">
          {nav('levels')}
        </Link>
        <Link href={`/${lang}/docs`} className="hs-btn px-4 py-2 text-xs">
          {nav('docs')}
        </Link>
        <Link href={`/${lang}/commands`} className="hs-btn px-4 py-2 text-xs">
          {nav('commands')}
        </Link>
        <Link href={`/${lang}/play`} className="hs-btn hidden px-4 py-2 text-xs sm:inline-flex">
          {nav('sandbox')}
        </Link>
        <LanguageSwitch />
      </nav>
    </header>
  );
}
