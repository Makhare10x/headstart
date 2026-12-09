import { z } from 'zod';

/** One thing the repository must look like for the level to count as solved. */
export const goalSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('repo-initialized'), label: z.string() }),
  z.object({ type: z.literal('file-staged'), label: z.string(), path: z.string() }),
  z.object({ type: z.literal('file-not-staged'), label: z.string(), path: z.string() }),
  z.object({
    type: z.literal('commit-count'),
    label: z.string(),
    /** Commits reachable from HEAD. */
    atLeast: z.number().int().min(1),
  }),
  z.object({ type: z.literal('file-committed'), label: z.string(), path: z.string() }),
  z.object({ type: z.literal('clean-worktree'), label: z.string() }),
]);

export const levelSchema = z.object({
  /** "1.3" means world 1, level 3. */
  id: z.string().regex(/^\d+\.\d+$/),
  world: z.number().int().min(0).max(6),
  title: z.string().min(1),
  /** One or two sentences: what the learner should achieve. */
  goal: z.string().min(1),
  /** Hedi's lines before and after the level. */
  story: z.object({ intro: z.string(), outro: z.string() }),
  start: z.object({
    files: z.record(z.string(), z.string()).default({}),
    /** Commands run before the learner starts, to build the starting repository. */
    setup: z.array(z.string()).default([]),
  }),
  goals: z.array(goalSchema).min(1),
  /** Three tiers: a nudge, the concept, then the exact command. */
  hints: z.tuple([z.string(), z.string(), z.string()]),
  /** The ideal number of commands, for the second star. */
  par: z.number().int().min(1),
  /** A known solution; CI runs it to prove every level can be solved. */
  solution: z.array(z.string()).min(1),
});

export type Goal = z.infer<typeof goalSchema>;
export type Level = z.infer<typeof levelSchema>;
