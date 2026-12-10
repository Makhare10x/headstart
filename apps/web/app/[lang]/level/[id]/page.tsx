import { levels, localizeLevel } from '@headstart/levels';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GameScreen, type LevelPath } from '@/components/game/GameScreen';
import { conceptsForLevel } from '@/docs';
import { isLocale } from '@/i18n/config';

export function generateStaticParams() {
  return levels.map((level) => ({ id: level.id }));
}

async function findLevel(params: PageProps<'/[lang]/level/[id]'>['params']) {
  const { lang, id } = await params;
  const index = levels.findIndex((l) => l.id === id);
  const level = levels[index];
  if (!level || !isLocale(lang)) return undefined;
  const neighbour = (i: number) => {
    const other = levels[i];
    return other ? { id: other.id, title: localizeLevel(other, lang).title } : undefined;
  };
  const path: LevelPath = {
    ids: levels.map((l) => l.id),
    prev: neighbour(index - 1),
    next: neighbour(index + 1),
  };
  return { level: localizeLevel(level, lang), docs: conceptsForLevel(level.id, lang), path };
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
  return (
    <GameScreen key={found.level.id} level={found.level} docs={found.docs} path={found.path} />
  );
}
