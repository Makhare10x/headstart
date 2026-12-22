import story01 from '../levels/0.1-too-many-copies.json';
import story02 from '../levels/0.2-snapshots.json';
import story03 from '../levels/0.3-meet-hedi.json';
import level11 from '../levels/1.1-hello-repo.json';
import level12 from '../levels/1.2-stage-it.json';
import level13 from '../levels/1.3-first-commit.json';
import level14 from '../levels/1.4-read-the-history.json';
import level15 from '../levels/1.5-what-changed.json';
import level16 from '../levels/1.6-oops-undo.json';
import lesson1a from '../levels/1.a-the-terminal.json';
import lesson1b from '../levels/1.b-your-first-repository.json';
import lesson1c from '../levels/1.c-stage-then-commit.json';
import lesson1d from '../levels/1.d-see-and-undo.json';
import level21 from '../levels/2.1-a-new-path.json';
import level22 from '../levels/2.2-parallel-work.json';
import level23 from '../levels/2.3-where-am-i.json';
import level24 from '../levels/2.4-lost-in-time.json';
import level25 from '../levels/2.5-clean-up.json';
import lesson2a from '../levels/2.a-branches.json';
import lesson2b from '../levels/2.b-head-and-time-travel.json';
import lesson2c from '../levels/2.c-clean-up-branches.json';
import level31 from '../levels/3.1-fast-forward.json';
import level32 from '../levels/3.2-two-become-one.json';
import level33 from '../levels/3.3-conflict.json';
import level34 from '../levels/3.4-abort-mission.json';
import lesson3a from '../levels/3.a-merging.json';
import lesson3b from '../levels/3.b-conflicts.json';
import level41 from '../levels/4.1-fix-the-last-commit.json';
import level42 from '../levels/4.2-step-back.json';
import level43 from '../levels/4.3-safe-undo.json';
import level44 from '../levels/4.4-straight-line.json';
import level45 from '../levels/4.5-pick-one.json';
import level46 from '../levels/4.6-hold-that-thought.json';
import lesson4a from '../levels/4.a-fix-and-step-back.json';
import lesson4b from '../levels/4.b-undo-safely.json';
import lesson4c from '../levels/4.c-move-and-copy.json';
import lesson4d from '../levels/4.d-park-your-work.json';
import { type Lesson, lessonSchema } from './lesson';
import { type Level, levelSchema } from './schema';
import { type Story, storySchema } from './story';

export * from './check';
export * from './lesson';
export * from './localize';
export * from './schema';
export * from './story';
export * from './terms';

/** Every level, validated when this module loads. */
export const levels: Level[] = [
  level11,
  level12,
  level13,
  level14,
  level15,
  level16,
  level21,
  level22,
  level23,
  level24,
  level25,
  level31,
  level32,
  level33,
  level34,
  level41,
  level42,
  level43,
  level44,
  level45,
  level46,
].map((raw) => levelSchema.parse(raw));

/** World 0: stories the learner taps through before typing anything, validated on load. */
export const stories: Story[] = [story01, story02, story03].map((raw) => storySchema.parse(raw));

/** Watch-and-tap lessons, each placed right before the level it leads into, validated on load. */
export const lessons: Lesson[] = [
  lesson1a,
  lesson1b,
  lesson1c,
  lesson1d,
  lesson2a,
  lesson2b,
  lesson2c,
  lesson3a,
  lesson3b,
  lesson4a,
  lesson4b,
  lesson4c,
  lesson4d,
].map((raw) => lessonSchema.parse(raw));

/**
 * Every stop on the road in playing order: the World 0 stories first, then each level with the
 * lessons that lead into it just before it.
 */
export const stopIds: string[] = [
  ...stories.map((s) => s.id),
  ...levels.flatMap((l) => [...lessons.filter((x) => x.before === l.id).map((x) => x.id), l.id]),
];

/** What kind of stop an id is. */
export function stopKind(id: string): 'story' | 'lesson' | 'level' | undefined {
  if (stories.some((s) => s.id === id)) return 'story';
  if (lessons.some((l) => l.id === id)) return 'lesson';
  if (levels.some((l) => l.id === id)) return 'level';
  return undefined;
}
