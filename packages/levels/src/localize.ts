import type { Level } from './schema';

/** The level with its texts in `locale`, or unchanged when there is no translation. */
export function localizeLevel(level: Level, locale: string): Level {
  const t = level.translations[locale];
  if (!t) return level;
  return {
    ...level,
    title: t.title,
    goal: t.goal,
    story: t.story,
    hints: t.hints,
    goals: level.goals.map((goal, i) => ({ ...goal, label: t.goals[i] ?? goal.label })),
    mistakes: level.mistakes.map((m, i) => ({ ...m, text: t.mistakes[i] ?? m.text })),
  };
}
