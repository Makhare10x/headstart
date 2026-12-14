import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { DocsHeader } from '@/components/docs/DocsHeader';
import { DocText } from '@/components/docs/DocText';
import { concepts } from '@/docs';
import { glossary } from '@/docs/glossary';
import { isLocale, type WorldText } from '@/i18n/config';

export async function generateMetadata({ params }: PageProps<'/[lang]/docs'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const tr = await getTranslations({ locale: lang });
  return { title: `${tr('meta.docs')} · HEADstart`, description: tr('docs.intro') };
}

const CARD_COLORS = [
  'bg-sky-soft',
  'bg-teal-soft',
  'bg-yellow-soft',
  'bg-violet-soft',
  'bg-orange-soft',
];

export default async function DocsIndex({ params }: PageProps<'/[lang]/docs'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  setRequestLocale(lang);
  const tr = await getTranslations({ locale: lang });
  const worldTexts: Record<number, WorldText | undefined> = (await getMessages({ locale: lang }))
    .levels.worlds;
  const worlds = [...new Set(concepts.map((c) => c.world))].sort((a, b) => a - b);
  let n = 0;
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1040px] flex-col gap-8 px-4 py-8 sm:px-6">
      <DocsHeader lang={lang} />
      <div className="flex flex-col gap-3">
        <p className="w-fit rounded-full border-2 border-ink bg-yellow px-3 py-1 font-mono text-xs">
          {tr('meta.docs')}
        </p>
        <h1 className="font-ui text-3xl font-semibold uppercase sm:text-5xl">
          {tr('docs.heading')}
        </h1>
        <p className="max-w-2xl text-lg text-ink-soft">{tr('docs.intro')}</p>
        <Link href={`/${lang}/commands`} className="hs-btn w-fit px-4 py-2 text-xs">
          {tr('docs.allCommands')} →
        </Link>
      </div>
      {worlds.map((w) => {
        const world = worldTexts[w];
        return (
          <section key={w} className="flex flex-col gap-4" aria-labelledby={`docs-world-${w}`}>
            <div>
              <p className="font-mono text-sm text-muted">{tr('levels.world', { n: w })}</p>
              <h2 id={`docs-world-${w}`} className="font-ui text-2xl font-semibold uppercase">
                {world?.title ?? tr('levels.world', { n: w })}
              </h2>
            </div>
            <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {concepts
                .filter((c) => c.world === w)
                .map((c) => {
                  n += 1;
                  const t = c.text[lang];
                  return (
                    <li key={c.slug}>
                      <Link
                        href={`/${lang}/docs/${c.slug}`}
                        className={`group flex h-full flex-col gap-3 rounded-lg border-2 border-ink p-5 shadow-pop transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-pop-lg ${CARD_COLORS[(n - 1) % CARD_COLORS.length]}`}
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-card font-ui font-semibold">
                          {n}
                        </span>
                        <span className="font-ui text-lg font-semibold uppercase">{t.title}</span>
                        <span className="text-sm text-ink-soft">{t.summary}</span>
                        <span className="flex flex-wrap gap-1.5">
                          {c.commands.slice(0, 3).map((cmd) => (
                            <code
                              key={cmd}
                              className="rounded-sm border border-ink/20 bg-card px-1.5 py-0.5 font-mono text-xs"
                            >
                              {cmd}
                            </code>
                          ))}
                        </span>
                        <span className="mt-auto font-ui text-xs text-brand uppercase group-hover:underline">
                          {tr('docs.read')}
                        </span>
                      </Link>
                    </li>
                  );
                })}
            </ol>
          </section>
        );
      })}
      <section className="flex flex-col gap-4" aria-labelledby="glossary">
        <div>
          <h2 id="glossary" className="font-ui text-2xl font-semibold uppercase">
            {tr('docs.glossary')}
          </h2>
          <p className="max-w-2xl text-ink-soft">{tr('docs.glossaryIntro')}</p>
        </div>
        <div className="overflow-x-auto rounded-md border-2 border-ink bg-card shadow-pop">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-sunken font-ui text-xs uppercase">
              <tr>
                <th className="border-b-2 border-ink px-3 py-2 font-semibold">{tr('docs.term')}</th>
                <th className="border-b-2 border-ink px-3 py-2 font-semibold">
                  {tr('docs.termOther')}
                </th>
                <th className="border-b-2 border-ink px-3 py-2 font-semibold">
                  {tr('docs.meaning')}
                </th>
              </tr>
            </thead>
            <tbody>
              {glossary.map((entry) => (
                <tr key={entry.term.en} className="border-b border-line-soft last:border-0">
                  <td className="px-3 py-2 align-top font-semibold">
                    <Link
                      href={`/${lang}/docs/${entry.concept}`}
                      className="text-brand underline decoration-2 underline-offset-2"
                    >
                      {entry.term[lang]}
                    </Link>
                  </td>
                  <td className="px-3 py-2 align-top font-mono text-xs text-ink-soft">
                    {entry.term[lang === 'ka' ? 'en' : 'ka']}
                  </td>
                  <td className="px-3 py-2 align-top text-ink-soft">
                    <DocText text={entry.meaning[lang]} lang={lang} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
