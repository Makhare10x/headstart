import {
  lessons,
  levels,
  localizeLesson,
  localizeLevel,
  localizeStory,
  stopIds,
  stories,
} from '@headstart/levels';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { GameScreen, type LevelPath } from '@/components/game/GameScreen';
import { LessonScreen } from '@/components/lesson/LessonScreen';
import { StoryScreen } from '@/components/story/StoryScreen';
import { conceptsForLevel } from '@/docs';
import { isLocale, type Locale } from '@/i18n/config';

export function generateStaticParams() {
  return stopIds.map((id) => ({ id }));
}

/** The title of any stop on the road, story or level, in `lang`. */
function titleOf(id: string, lang: Locale): string {
  const story = stories.find((s) => s.id === id);
  if (story) return localizeStory(story, lang).title;
  const lesson = lessons.find((l) => l.id === id);
  if (lesson) return localizeLesson(lesson, lang).title;
  const level = levels.find((l) => l.id === id);
  return level ? localizeLevel(level, lang).title : id;
}

async function findStop(params: PageProps<'/[lang]/level/[id]'>['params']) {
  const { lang, id } = await params;
  const index = stopIds.indexOf(id);
  if (index < 0 || !isLocale(lang)) return undefined;
  const neighbour = (i: number) => {
    const other = stopIds[i];
    return other ? { id: other, title: titleOf(other, lang) } : undefined;
  };
  const path: LevelPath = { ids: stopIds, prev: neighbour(index - 1), next: neighbour(index + 1) };
  const story = stories.find((s) => s.id === id);
  if (story) {
    const nextWorld = (await getMessages({ locale: lang })).levels.worlds['1'].title;
    return {
      kind: 'story' as const,
      story: localizeStory(story, lang),
      docs: conceptsForLevel(story.id, lang),
      path,
      nextWorld,
    };
  }
  const lesson = lessons.find((l) => l.id === id);
  if (lesson) {
    return {
      kind: 'lesson' as const,
      lesson: localizeLesson(lesson, lang),
      // A lesson explains the same concepts as the level it leads into.
      docs: conceptsForLevel(lesson.before, lang),
      path,
    };
  }
  const level = levels.find((l) => l.id === id);
  if (!level) return undefined;
  return {
    kind: 'level' as const,
    level: localizeLevel(level, lang),
    docs: conceptsForLevel(level.id, lang),
    path,
  };
}

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/level/[id]'>): Promise<Metadata> {
  const found = await findStop(params);
  if (!found) return { title: 'HEADstart' };
  const { id, title } =
    found.kind === 'story' ? found.story : found.kind === 'lesson' ? found.lesson : found.level;
  return { title: `${id} ${title} · HEADstart` };
}

export default async function LevelPage({ params }: PageProps<'/[lang]/level/[id]'>) {
  setRequestLocale((await params).lang as Locale);
  const found = await findStop(params);
  if (!found) notFound();
  if (found.kind === 'story') {
    return (
      <StoryScreen
        key={found.story.id}
        story={found.story}
        path={found.path}
        nextWorld={found.nextWorld}
        docs={found.docs}
      />
    );
  }
  if (found.kind === 'lesson') {
    return (
      <LessonScreen
        key={found.lesson.id}
        lesson={found.lesson}
        path={found.path}
        docs={found.docs}
      />
    );
  }
  return (
    <GameScreen key={found.level.id} level={found.level} docs={found.docs} path={found.path} />
  );
}
