import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { Logo } from '@/components/ui/Logo';

/** Any address that leads nowhere, in the learner's language: a detached HEAD with no commit. */
export default async function NotFound() {
  const locale = await getLocale();
  const t = await getTranslations('notFound');
  const tGame = await getTranslations('game');
  return (
    <main className="mx-auto flex min-h-dvh max-w-[720px] flex-col gap-8 px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <Logo href={`/${locale}`} />
        <LanguageSwitch />
      </div>
      <div className="hs-card flex flex-col gap-5 p-6 sm:p-8">
        <p className="font-mono text-sm text-muted">404</p>
        <h1 className="font-ui text-3xl font-semibold uppercase sm:text-4xl">{t('heading')}</h1>
        <p className="text-lg text-ink-soft">{t('text')}</p>
        <div
          className="rounded-lg border-2 border-ink bg-ink p-4 font-mono text-sm text-white"
          aria-hidden
        >
          <p>
            <span className="hs-term-green">$</span> git switch this-page
          </p>
          <p className="hs-term-red">fatal: invalid reference: this-page</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={`/${locale}/levels`} className="hs-btn hs-btn-primary px-6 py-3 text-sm">
            {tGame('backToMap')}
          </Link>
          <Link href={`/${locale}`} className="hs-btn px-6 py-3 text-sm">
            {t('home')}
          </Link>
        </div>
      </div>
    </main>
  );
}
