import { levels, localizeLevel } from '@headstart/levels';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GameScreen } from '@/components/game/GameScreen';
import { isLocale } from '@/i18n/config';

export function generateStaticParams() {
  return levels.map((level) => ({ id: level.id }));
}

async function findLevel(params: PageProps<'/[lang]/level/[id]'>['params']) {
  const { lang, id } = await params;
  const level = levels.find((l) => l.id === id);
  return level && isLocale(lang) ? localizeLevel(level, lang) : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/level/[id]'>): Promise<Metadata> {
  const level = await findLevel(params);
  return { title: level ? `${level.id} ${level.title} · HEADstart` : 'HEADstart' };
}

export default async function LevelPage({ params }: PageProps<'/[lang]/level/[id]'>) {
  const level = await findLevel(params);
  if (!level) notFound();
  return <GameScreen key={level.id} level={level} />;
}
