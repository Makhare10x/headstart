import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { Logo } from '@/components/ui/Logo';
import { PrivacyNote } from '@/components/ui/PrivacyNote';
import { isLocale } from '@/i18n/config';

const STEP_COLORS = ['bg-sky-soft', 'bg-teal-soft', 'bg-yellow-soft'];
const STEPS = ['type', 'watch', 'levelUp'] as const;

/** A small decorative commit graph: main, plus a feature branch that grows out of it. */
function HeroGraph() {
  return (
    <svg viewBox="0 0 320 150" className="w-full max-w-md" aria-hidden>
      <path d="M30 100 H290" stroke="#1b1a1f" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M110 100 C140 100 140 45 170 45 H250"
        stroke="#1f9d7c"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        className="hs-hero-branch"
      />
      {[30, 110, 190, 290].map((x) => (
        <circle key={x} cx={x} cy={100} r="13" fill="#3d8ef0" stroke="#1b1a1f" strokeWidth="3" />
      ))}
      {[170, 250].map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy={45}
          r="13"
          fill="#1f9d7c"
          stroke="#1b1a1f"
          strokeWidth="3"
          className="hs-hero-pop"
          style={{ animationDelay: `${0.9 + i * 0.25}s` }}
        />
      ))}
      <g className="hs-hero-pop" style={{ animationDelay: '1.5s' }}>
        <rect
          x="216"
          y="6"
          width="70"
          height="22"
          rx="6"
          fill="#dcf4ec"
          stroke="#1b1a1f"
          strokeWidth="2"
        />
        <text
          x="251"
          y="21"
          textAnchor="middle"
          fontFamily="var(--font-mono)"
          fontSize="12"
          fill="#1b1a1f"
        >
          feature
        </text>
      </g>
      <rect
        x="261"
        y="124"
        width="58"
        height="22"
        rx="6"
        fill="#ce2a4c"
        stroke="#1b1a1f"
        strokeWidth="2"
      />
      <text
        x="290"
        y="139"
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="12"
        fill="#fff"
      >
        HEAD
      </text>
    </svg>
  );
}

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  setRequestLocale(lang);
  const t = await getTranslations({ locale: lang, namespace: 'home' });
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1040px] flex-col justify-center gap-10 px-4 py-12 sm:px-6">
      <div className="flex justify-end">
        <LanguageSwitch />
      </div>
      <div className="grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-6">
          <p className="w-fit rounded-full border-2 border-ink bg-yellow px-3 py-1 font-mono text-xs">
            {t('tagline')}
          </p>
          <h1>
            <Logo href={`/${lang}`} size="lg" />
          </h1>
          <p className="max-w-xl text-lg text-ink-soft">{t('intro')}</p>
          <div className="flex flex-wrap gap-4">
            <Link href={`/${lang}/levels`} className="hs-btn hs-btn-primary px-8 py-3.5 text-lg">
              {t('start')}
            </Link>
            <Link href={`/${lang}/play`} className="hs-btn px-8 py-3.5 text-lg">
              {t('sandbox')}
            </Link>
            <Link href={`/${lang}/docs`} className="hs-btn px-8 py-3.5 text-lg">
              {(await getTranslations({ locale: lang }))('nav.docs')}
            </Link>
          </div>
        </div>
        <div className="hs-card hs-dots flex items-center justify-center p-6">
          <HeroGraph />
        </div>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
        {STEPS.map((key) => ({ label: t(`steps.${key}.label`), text: t(`steps.${key}.text`) })).map(
          (step, i) => (
            <li key={step.label} className={`rounded-lg border-2 border-ink p-4 ${STEP_COLORS[i]}`}>
              <p className="font-ui text-sm font-semibold uppercase">{step.label}</p>
              <p className="text-sm text-ink-soft">{step.text}</p>
            </li>
          ),
        )}
      </ul>
      <PrivacyNote />
    </main>
  );
}
