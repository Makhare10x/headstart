import story01 from '../levels/0.1-too-many-copies.json';
import story02 from '../levels/0.2-snapshots.json';
import story03 from '../levels/0.3-meet-hedi.json';
import level11 from '../levels/1.1-hello-repo.json';
import level12 from '../levels/1.2-stage-it.json';
import level13 from '../levels/1.3-first-commit.json';
import level14 from '../levels/1.4-read-the-history.json';
import level15 from '../levels/1.5-what-changed.json';
import level16 from '../levels/1.6-oops-undo.json';
import level21 from '../levels/2.1-a-new-path.json';
import level22 from '../levels/2.2-parallel-work.json';
import level23 from '../levels/2.3-where-am-i.json';
import level24 from '../levels/2.4-lost-in-time.json';
import level25 from '../levels/2.5-clean-up.json';
import level31 from '../levels/3.1-fast-forward.json';
import level32 from '../levels/3.2-two-become-one.json';
import level33 from '../levels/3.3-conflict.json';
import level34 from '../levels/3.4-abort-mission.json';
import { type Level, levelSchema } from './schema';
import { type Story, storySchema } from './story';

export * from './check';
export * from './localize';
export * from './schema';
export * from './story';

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
].map((raw) => levelSchema.parse(raw));

/** World 0: stories the learner taps through before typing anything, validated on load. */
export const stories: Story[] = [story01, story02, story03].map((raw) => storySchema.parse(raw));

/** Every stop on the road in playing order: the stories first, then the levels. */
export const stopIds: string[] = [...stories.map((s) => s.id), ...levels.map((l) => l.id)];
