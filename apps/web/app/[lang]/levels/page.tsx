import { levels, localizeLevel } from '@headstart/levels';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { Logo } from '@/components/ui/Logo';
import { isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { format } from '@/i18n/format';

export async function generateMetadata({ params }: PageProps<'/[lang]/levels'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: `${getDictionary(lang).meta.levels} · HEADstart` } : {};
}

const CARD_COLORS = [
  'bg-sky-soft',
  'bg-teal-soft',
  'bg-yellow-soft',
  'bg-violet-soft',
  'bg-orange-soft',
];

export default async function LevelsPage({ params }: PageProps<'/[lang]/levels'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const worlds = [...new Set(levels.map((l) => l.world))].sort((a, b) => a - b);
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1040px] flex-col gap-8 px-4 py-8 sm:px-6">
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
      {worlds.map((n) => {
        const world = dict.levels.worlds[n];
        const inWorld = levels.filter((l) => l.world === n);
        return (
          <section key={n} className="flex flex-col gap-5" aria-labelledby={`world-${n}`}>
            <div className="flex flex-col gap-2">
              <p className="font-mono text-sm text-muted">{format(dict.levels.world, { n })}</p>
              <h2
                id={`world-${n}`}
                className="font-ui text-3xl font-semibold uppercase sm:text-4xl"
              >
                {world?.title ?? format(dict.levels.world, { n })}
              </h2>
              {world && <p className="max-w-xl text-ink-soft">{world.text}</p>}
            </div>
            <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {inWorld.map((raw, i) => {
                const level = localizeLevel(raw, lang);
                return (
                  <li key={level.id}>
                    <Link
                      href={`/${lang}/level/${level.id}`}
                      className={`group flex h-full flex-col gap-3 rounded-lg border-2 border-ink p-5 shadow-pop transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-pop-lg ${CARD_COLORS[i % CARD_COLORS.length]}`}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-card font-ui font-semibold">
                        {level.id.split('.')[1]}
                      </span>
                      <span className="font-ui text-lg font-semibold uppercase">{level.title}</span>
                      <span className="text-sm text-ink-soft">{level.goal}</span>
                      <span className="mt-auto font-ui text-xs text-brand uppercase group-hover:underline">
                        {format(dict.levels.play, { id: level.id })}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </main>
  );
}
