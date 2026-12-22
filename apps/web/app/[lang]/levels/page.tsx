import {
  lessons,
  levels,
  localizeLesson,
  localizeLevel,
  localizeStory,
  stopIds,
  stories,
} from '@headstart/levels';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { LevelMap, type MapWorld } from '@/components/levels/LevelMap';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { Logo } from '@/components/ui/Logo';
import { PrivacyNote } from '@/components/ui/PrivacyNote';
import { isLocale, type WorldText } from '@/i18n/config';

export async function generateMetadata({ params }: PageProps<'/[lang]/levels'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang)
    ? { title: `${(await getTranslations({ locale: lang }))('meta.levels')} · HEADstart` }
    : {};
}

export default async function LevelsPage({ params }: PageProps<'/[lang]/levels'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  setRequestLocale(lang);
  const tr = await getTranslations({ locale: lang });
  const worldTexts: Record<number, WorldText | undefined> = (await getMessages({ locale: lang }))
    .levels.worlds;
  const worlds: MapWorld[] = [...new Set([...stories, ...levels].map((l) => l.world))]
    .sort((a, b) => a - b)
    .map((n) => ({
      n,
      title: worldTexts[n]?.title ?? tr('levels.world', { n }),
      text: worldTexts[n]?.text ?? '',
      // In road order: stories, then each level with the lessons that lead into it.
      levels: stopIds
        .map((id) => {
          const story = stories.find((x) => x.id === id);
          if (story) return { ...localizeStory(story, lang), lesson: false };
          const lesson = lessons.find((x) => x.id === id);
          if (lesson) return { ...localizeLesson(lesson, lang), lesson: true };
          return { ...localizeLevel(levels.find((x) => x.id === id)!, lang), lesson: false };
        })
        .filter((stop) => stop.world === n)
        .map(({ id, title, goal, lesson }) => ({ id, title, goal, lesson })),
    }));
  return (
    <main className="mx-auto flex min-h-dvh max-w-[760px] flex-col gap-8 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Logo href={`/${lang}`} />
        <div className="flex items-center gap-2">
          <Link href={`/${lang}/docs`} className="hs-btn px-4 py-2 text-xs">
            {tr('nav.docs')}
          </Link>
          <Link href={`/${lang}/commands`} className="hs-btn px-4 py-2 text-xs">
            {tr('nav.commands')}
          </Link>
          <Link href={`/${lang}/play`} className="hs-btn px-4 py-2 text-xs">
            {tr('nav.sandbox')}
          </Link>
          <LanguageSwitch />
        </div>
      </header>
      <h1 className="sr-only">{tr('meta.levels')}</h1>
      <LevelMap worlds={worlds} />
      <PrivacyNote />
    </main>
  );
}
