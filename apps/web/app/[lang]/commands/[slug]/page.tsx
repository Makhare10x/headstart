import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { DocBlocks } from '@/components/docs/DocBlocks';
import { DocsHeader } from '@/components/docs/DocsHeader';
import { DocText } from '@/components/docs/DocText';
import { commandDocs, findCommand, findConcept } from '@/docs';
import { isLocale } from '@/i18n/config';
import { plainText } from '@/lib/inline';

export const dynamicParams = false;

export function generateStaticParams() {
  return commandDocs.map((c) => ({ slug: c.slug }));
}

async function load(params: PageProps<'/[lang]/commands/[slug]'>['params']) {
  const { lang, slug } = await params;
  const command = findCommand(slug);
  return command && isLocale(lang) ? { command, lang } : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/commands/[slug]'>): Promise<Metadata> {
  const found = await load(params);
  if (!found) return {};
  return {
    title: `${found.command.name} · HEADstart`,
    description: plainText(found.command.text[found.lang].summary),
  };
}

export default async function CommandPage({ params }: PageProps<'/[lang]/commands/[slug]'>) {
  const found = await load(params);
  if (!found) notFound();
  const { command, lang } = found;
  setRequestLocale(lang);
  const tr = await getTranslations({ locale: lang });
  const t = await getTranslations({ locale: lang, namespace: 'commands' });
  const index = commandDocs.indexOf(command);
  const prev = commandDocs[index - 1];
  const next = commandDocs[index + 1];

  return (
    <main className="mx-auto flex min-h-dvh max-w-[1100px] flex-col gap-8 px-4 py-8 sm:px-6">
      <DocsHeader lang={lang} />
      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label={t('all')} className="hidden lg:block">
          <div className="sticky top-6 flex flex-col gap-0.5">
            <Link
              href={`/${lang}/commands`}
              className="mb-2 font-ui text-xs font-semibold text-muted uppercase hover:text-ink"
            >
              {t('all')}
            </Link>
            {commandDocs.map((c) => {
              const current = c.slug === command.slug;
              return (
                <Link
                  key={c.slug}
                  href={`/${lang}/commands/${c.slug}`}
                  aria-current={current ? 'page' : undefined}
                  className={`rounded-md border-2 px-3 py-1 font-mono text-sm ${current ? 'border-ink bg-card font-semibold shadow-pop-sm' : 'border-transparent text-ink-soft hover:text-ink'}`}
                >
                  {c.name}
                </Link>
              );
            })}
          </div>
        </nav>

        <article className="flex min-w-0 flex-col gap-4">
          <Link
            href={`/${lang}/commands`}
            className="font-mono text-sm text-muted hover:text-ink lg:hidden"
          >
            ← {t('all')}
          </Link>
          <p className="font-mono text-sm text-muted">
            {command.group === 'git' ? t('git') : t('shell')}
          </p>
          <h1 className="font-mono text-3xl font-semibold sm:text-4xl">{command.name}</h1>
          <p className="text-lg leading-relaxed text-ink-soft">
            <DocText text={command.text[lang].summary} lang={lang} />
          </p>

          <h2 className="mt-4 font-ui text-xl font-semibold uppercase">{t('usage')}</h2>
          <ul className="flex flex-col gap-2">
            {command.forms.map((form) => (
              <li
                key={form.syntax}
                className="flex flex-col gap-1 rounded-md border-2 border-ink bg-card p-3 sm:flex-row sm:items-baseline sm:gap-4"
              >
                <code className="shrink-0 font-mono text-sm font-semibold text-brand sm:w-72">
                  {form.syntax}
                </code>
                <span className="text-sm text-ink-soft">
                  <DocText text={form.text[lang]} lang={lang} />
                </span>
              </li>
            ))}
          </ul>

          <h2 className="mt-4 font-ui text-xl font-semibold uppercase">{t('options')}</h2>
          {command.options.length > 0 ? (
            <div className="overflow-x-auto rounded-md border-2 border-ink bg-card">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-sunken font-ui text-xs uppercase">
                  <tr>
                    <th className="border-b-2 border-ink px-3 py-2 font-semibold">{t('option')}</th>
                    <th className="border-b-2 border-ink px-3 py-2 font-semibold">
                      {t('meaning')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {command.options.map((option) => (
                    <tr key={option.flag} className="border-b border-line-soft last:border-0">
                      <td className="px-3 py-2 align-top font-mono text-xs whitespace-nowrap">
                        {option.flag}
                      </td>
                      <td className="px-3 py-2 align-top text-ink-soft">
                        <DocText text={option.text[lang]} lang={lang} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted">{t('noOptions')}</p>
          )}

          <DocBlocks body={command.text[lang].body} examples={command.examples} lang={lang} />

          {command.concepts.length > 0 && (
            <section className="mt-6 flex flex-col gap-3" aria-labelledby="concepts">
              <h2 id="concepts" className="font-ui text-xl font-semibold uppercase">
                {t('concepts')}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {command.concepts.map((slug) => {
                  const concept = findConcept(slug);
                  if (!concept) return null;
                  return (
                    <li key={slug}>
                      <Link
                        href={`/${lang}/docs/${slug}`}
                        className="flex h-full flex-col gap-1 rounded-md border-2 border-ink bg-teal-soft p-3 shadow-pop-sm transition-transform hover:-translate-y-0.5"
                      >
                        <span className="font-ui text-sm font-semibold uppercase">
                          {concept.text[lang].title}
                        </span>
                        <span className="text-sm text-ink-soft">{concept.text[lang].summary}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <nav className="mt-6 flex justify-between gap-3 border-t-2 border-ink pt-4">
            {prev ? (
              <Link
                href={`/${lang}/commands/${prev.slug}`}
                className="flex flex-col text-sm hover:text-brand"
              >
                <span className="font-ui text-xs text-muted uppercase">← {tr('docs.prev')}</span>
                <span className="font-mono font-semibold">{prev.name}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link
                href={`/${lang}/commands/${next.slug}`}
                className="flex flex-col text-right text-sm hover:text-brand"
              >
                <span className="font-ui text-xs text-muted uppercase">{tr('docs.next')} →</span>
                <span className="font-mono font-semibold">{next.name}</span>
              </Link>
            )}
          </nav>
        </article>
      </div>
    </main>
  );
}
