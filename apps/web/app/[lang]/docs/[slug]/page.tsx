import { levels, localizeLevel, localizeStory, stories } from '@headstart/levels';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DocBlocks, sectionsOf } from '@/components/docs/DocBlocks';
import { DocsHeader } from '@/components/docs/DocsHeader';
import { commandsForConcept, concepts, findConcept, neighbours } from '@/docs';
import { isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';
import { format } from '@/i18n/format';
import { plainText } from '@/lib/inline';

export const dynamicParams = false;

export function generateStaticParams() {
  return concepts.map((c) => ({ slug: c.slug }));
}

async function load(params: PageProps<'/[lang]/docs/[slug]'>['params']) {
  const { lang, slug } = await params;
  const concept = findConcept(slug);
  return concept && isLocale(lang) ? { concept, lang } : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/docs/[slug]'>): Promise<Metadata> {
  const found = await load(params);
  if (!found) return {};
  const t = found.concept.text[found.lang];
  return { title: `${t.title} · HEADstart`, description: plainText(t.summary) };
}

export default async function ConceptPage({ params }: PageProps<'/[lang]/docs/[slug]'>) {
  const found = await load(params);
  if (!found) notFound();
  const { concept, lang } = found;
  const dict = getDictionary(lang);
  const t = concept.text[lang];
  const sections = sectionsOf(t.body);
  const reference = commandsForConcept(concept.slug);
  // Stories (World 0) and levels alike: the page only needs each stop's id and title.
  const practise = concept.levels.flatMap((id): { id: string; title: string }[] => {
    const story = stories.find((s) => s.id === id);
    if (story) return [localizeStory(story, lang)];
    const level = levels.find((l) => l.id === id);
    return level ? [localizeLevel(level, lang)] : [];
  });
  const { prev, next } = neighbours(concept.slug);

  return (
    <main className="mx-auto flex min-h-dvh max-w-[1100px] flex-col gap-8 px-4 py-8 sm:px-6">
      <DocsHeader lang={lang} />
      <div className="grid gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
        <nav aria-label={dict.meta.docs} className="hidden lg:block">
          <div className="sticky top-6 flex flex-col gap-1">
            <Link
              href={`/${lang}/docs`}
              className="mb-2 font-ui text-xs font-semibold text-muted uppercase hover:text-ink"
            >
              {dict.docs.allDocs}
            </Link>
            {concepts.map((c) => {
              const current = c.slug === concept.slug;
              return (
                <Link
                  key={c.slug}
                  href={`/${lang}/docs/${c.slug}`}
                  aria-current={current ? 'page' : undefined}
                  className={`rounded-md border-2 px-3 py-1.5 text-sm ${current ? 'border-ink bg-card font-semibold shadow-pop-sm' : 'border-transparent text-ink-soft hover:text-ink'}`}
                >
                  {c.text[lang].title}
                </Link>
              );
            })}
          </div>
        </nav>

        <article className="flex min-w-0 flex-col gap-4">
          <Link
            href={`/${lang}/docs`}
            className="font-mono text-sm text-muted hover:text-ink lg:hidden"
          >
            ← {dict.docs.allDocs}
          </Link>
          <p className="font-mono text-sm text-muted">
            {format(dict.levels.world, { n: concept.world })}
          </p>
          <h1 className="font-ui text-3xl font-semibold uppercase sm:text-4xl">{t.title}</h1>
          <p className="text-lg leading-relaxed text-ink-soft">{t.summary}</p>

          <div className="hs-card flex flex-col gap-4 p-4 sm:flex-row sm:gap-8">
            <div className="flex flex-col gap-2">
              <p className="font-ui text-xs font-semibold uppercase">{dict.docs.commands}</p>
              <ul className="flex flex-wrap gap-1.5">
                {concept.commands.map((cmd) => (
                  <li key={cmd}>
                    <code className="rounded-sm border border-line-soft bg-sunken px-1.5 py-0.5 font-mono text-xs">
                      {cmd}
                    </code>
                  </li>
                ))}
              </ul>
              {reference.length > 0 && (
                <>
                  <p className="mt-2 font-ui text-xs font-semibold uppercase">
                    {dict.docs.reference}
                  </p>
                  <ul className="flex flex-wrap gap-1.5">
                    {reference.map((cmd) => (
                      <li key={cmd.slug}>
                        <Link
                          href={`/${lang}/commands/${cmd.slug}`}
                          className="rounded-sm border-2 border-ink bg-yellow-soft px-1.5 py-0.5 font-mono text-xs hover:bg-yellow"
                        >
                          {cmd.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <p className="font-ui text-xs font-semibold uppercase">{dict.docs.onThisPage}</p>
              <ul className="flex flex-col gap-1 text-sm">
                {sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="text-ink-soft hover:text-brand hover:underline">
                      {s.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <DocBlocks body={t.body} examples={concept.examples} lang={lang} dict={dict} />

          {practise.length > 0 && (
            <section className="mt-6 flex flex-col gap-3" aria-labelledby="practise">
              <h2 id="practise" className="font-ui text-xl font-semibold uppercase">
                {dict.docs.practise}
              </h2>
              <ul className="flex flex-wrap gap-3">
                {practise.map((level) => (
                  <li key={level.id}>
                    <Link
                      href={`/${lang}/level/${level.id}`}
                      className="hs-btn hs-btn-primary px-4 py-2 text-xs"
                    >
                      {format(dict.docs.practiseLevel, { id: level.id, title: level.title })}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href={`/${lang}/play`} className="hs-btn px-4 py-2 text-xs">
                    {dict.docs.tryIt}
                  </Link>
                </li>
              </ul>
            </section>
          )}

          <section className="mt-6 flex flex-col gap-3" aria-labelledby="related">
            <h2 id="related" className="font-ui text-xl font-semibold uppercase">
              {dict.docs.related}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {concept.related.map((slug) => {
                const other = findConcept(slug);
                if (!other) return null;
                return (
                  <li key={slug}>
                    <Link
                      href={`/${lang}/docs/${slug}`}
                      className="flex h-full flex-col gap-1 rounded-md border-2 border-ink bg-card p-3 shadow-pop-sm transition-transform hover:-translate-y-0.5"
                    >
                      <span className="font-ui text-sm font-semibold uppercase">
                        {other.text[lang].title}
                      </span>
                      <span className="text-sm text-ink-soft">{other.text[lang].summary}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <nav className="mt-6 flex justify-between gap-3 border-t-2 border-ink pt-4">
            {prev ? (
              <Link
                href={`/${lang}/docs/${prev.slug}`}
                className="flex flex-col text-sm hover:text-brand"
              >
                <span className="font-ui text-xs text-muted uppercase">← {dict.docs.prev}</span>
                <span className="font-semibold">{prev.text[lang].title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link
                href={`/${lang}/docs/${next.slug}`}
                className="flex flex-col text-right text-sm hover:text-brand"
              >
                <span className="font-ui text-xs text-muted uppercase">{dict.docs.next} →</span>
                <span className="font-semibold">{next.text[lang].title}</span>
              </Link>
            )}
          </nav>
        </article>
      </div>
    </main>
  );
}
