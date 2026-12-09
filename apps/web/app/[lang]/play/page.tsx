import type { Metadata } from 'next';
import { GameScreen } from '@/components/game/GameScreen';
import { isLocale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionaries';

export async function generateMetadata({ params }: PageProps<'/[lang]/play'>): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? { title: `${getDictionary(lang).meta.sandbox} · HEADstart` } : {};
}

export default function PlayPage() {
  return <GameScreen />;
}
