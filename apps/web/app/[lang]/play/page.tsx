import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { GameScreen } from '@/components/game/GameScreen';
import { isLocale } from '@/i18n/config';

export async function generateMetadata({ params }: PageProps<'/[lang]/play'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang)
    ? { title: `${(await getTranslations({ locale: lang }))('meta.sandbox')} · HEADstart` }
    : {};
}

export default async function PlayPage({ params }: PageProps<'/[lang]/play'>) {
  const { lang } = await params;
  if (isLocale(lang)) setRequestLocale(lang);
  return <GameScreen />;
}
