import { levels } from '@headstart/levels';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GameScreen } from '@/components/game/GameScreen';

export function generateStaticParams() {
  return levels.map((level) => ({ id: level.id }));
}

export async function generateMetadata({ params }: PageProps<'/level/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const level = levels.find((l) => l.id === id);
  return { title: level ? `${level.id} ${level.title} · HEADstart` : 'HEADstart' };
}

export default async function LevelPage({ params }: PageProps<'/level/[id]'>) {
  const { id } = await params;
  const level = levels.find((l) => l.id === id);
  if (!level) notFound();
  return <GameScreen key={level.id} level={level} />;
}
