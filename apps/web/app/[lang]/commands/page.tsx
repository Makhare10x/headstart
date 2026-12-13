import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { DocsHeader } from '@/components/docs/DocsHeader';
import { commandDocs } from '@/docs';
import { isLocale } from '@/i18n/config';

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/commands'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const tr = await getTranslations({ locale: lang });
  return { title: `${tr('meta.commands')} · HEADstart`, description: tr('commands.intro') };
}

export default async function CommandsIndex({ params }: PageProps<'/[lang]/commands'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  setRequestLocale(lang);
  const tr = await getTranslations({ locale: lang });
  const groups = [
    { id: 'git', title: tr('commands.git'), accent: 'bg-brand' },
    { id: 'shell', title: tr('commands.shell'), accent: 'bg-sky' },
  ] as const;

  return (
    <main className="mx-auto flex min-h-dvh max-w-[1040px] flex-col gap-8 px-4 py-8 sm:px-6">
      <DocsHeader lang={lang} />
      <div className="flex flex-col gap-3">
        <p className="w-fit rounded-full border-2 border-ink bg-yellow px-3 py-1 font-mono text-xs">
          {tr('meta.commands')}
        </p>
        <h1 className="font-ui text-3xl font-semibold uppercase sm:text-5xl">
          {tr('commands.heading')}
        </h1>
        <p className="max-w-2xl text-lg text-ink-soft">{tr('commands.intro')}</p>
      </div>

      {groups.map((group) => (
        <section
          key={group.id}
          className="flex flex-col gap-4"
          aria-labelledby={`group-${group.id}`}
        >
          <h2
            id={`group-${group.id}`}
            className="flex items-center gap-2 font-ui text-2xl font-semibold uppercase"
          >
            <span
              aria-hidden
              className={`h-3 w-3 rounded-full border-2 border-ink ${group.accent}`}
            />
            {group.title}
          </h2>
          <ul className="hs-card divide-y-2 divide-ink/10 overflow-hidden">
            {commandDocs
              .filter((c) => c.group === group.id)
              .map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/${lang}/commands/${c.slug}`}
                    className="group grid gap-2 p-4 transition-colors hover:bg-yellow-soft sm:grid-cols-[180px_1fr] sm:gap-6"
                  >
                    <code className="font-mono text-base font-semibold text-ink group-hover:text-brand">
                      {c.name}
                    </code>
                    <span className="flex flex-col gap-2">
                      <span className="text-sm text-ink-soft">{c.text[lang].summary}</span>
                      <span className="flex flex-wrap gap-1.5">
                        {c.forms.map((f) => (
                          <code
                            key={f.syntax}
                            className="rounded-sm border border-line-soft bg-sunken px-1.5 py-0.5 font-mono text-xs"
                          >
                            {f.syntax}
                          </code>
                        ))}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
