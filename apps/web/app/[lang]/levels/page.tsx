import { levels, localizeLevel, localizeStory, stories } from '@headstart/levels';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LevelMap, type MapWorld } from '@/components/levels/LevelMap';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { Logo } from '@/components/ui/Logo';
import { isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { format } from '@/i18n/format';

export async function generateMetadata({ params }: PageProps<'/[lang]/levels'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: `${getDictionary(lang).meta.levels} · HEADstart` } : {};
}

export default async function LevelsPage({ params }: PageProps<'/[lang]/levels'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const worlds: MapWorld[] = [...new Set([...stories, ...levels].map((l) => l.world))]
    .sort((a, b) => a - b)
    .map((n) => ({
      n,
      title: dict.levels.worlds[n]?.title ?? format(dict.levels.world, { n }),
      text: dict.levels.worlds[n]?.text ?? '',
      levels: [
        ...stories.filter((s) => s.world === n).map((raw) => localizeStory(raw, lang)),
        ...levels.filter((l) => l.world === n).map((raw) => localizeLevel(raw, lang)),
      ].map(({ id, title, goal }) => ({ id, title, goal })),
    }));
  return (
    <main className="mx-auto flex min-h-dvh max-w-[760px] flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Logo href={`/${lang}`} />
        <div className="flex items-center gap-2">
          <Link href={`/${lang}/docs`} className="hs-btn px-4 py-2 text-xs">
            {dict.nav.docs}
          </Link>
          <Link href={`/${lang}/commands`} className="hs-btn px-4 py-2 text-xs">
            {dict.nav.commands}
          </Link>
          <Link href={`/${lang}/play`} className="hs-btn px-4 py-2 text-xs">
            {dict.nav.sandbox}
          </Link>
          <LanguageSwitch />
        </div>
      </header>
      <h1 className="sr-only">{dict.meta.levels}</h1>
      <LevelMap worlds={worlds} />
    </main>
  );
}
