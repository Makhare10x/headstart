import { levels, localizeLevel } from '@headstart/levels';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GameScreen } from '@/components/game/GameScreen';
import { conceptsForLevel } from '@/docs';
import { isLocale } from '@/i18n/config';

export function generateStaticParams() {
  return levels.map((level) => ({ id: level.id }));
}

async function findLevel(params: PageProps<'/[lang]/level/[id]'>['params']) {
  const { lang, id } = await params;
  const level = levels.find((l) => l.id === id);
  return level && isLocale(lang)
    ? { level: localizeLevel(level, lang), docs: conceptsForLevel(level.id, lang) }
    : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/level/[id]'>): Promise<Metadata> {
  const found = await findLevel(params);
  return { title: found ? `${found.level.id} ${found.level.title} · HEADstart` : 'HEADstart' };
}

export default async function LevelPage({ params }: PageProps<'/[lang]/level/[id]'>) {
  const found = await findLevel(params);
  if (!found) notFound();
  return <GameScreen key={found.level.id} level={found.level} docs={found.docs} />;
}
