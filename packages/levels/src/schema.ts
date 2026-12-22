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
    /** At most this many, to check that a commit was replaced rather than added. */
    atMost: z.number().int().min(1).optional(),
  }),
  z.object({ type: z.literal('file-committed'), label: z.string(), path: z.string() }),
  z.object({ type: z.literal('clean-worktree'), label: z.string() }),
  /** The file may be tracked, but none of its changes are staged. */
  z.object({ type: z.literal('change-not-staged'), label: z.string(), path: z.string() }),
  /** The file is the same in the working directory, the staging area and the last commit. */
  z.object({ type: z.literal('file-unchanged'), label: z.string(), path: z.string() }),
  z.object({ type: z.literal('file-exists'), label: z.string(), path: z.string() }),
  z.object({ type: z.literal('file-absent'), label: z.string(), path: z.string() }),
  /** The working copy of the file contains this text. */
  z.object({
    type: z.literal('file-contains'),
    label: z.string(),
    path: z.string(),
    text: z.string().min(1),
  }),
  /** The working copy of the file differs from the last commit (uncommitted work). */
  z.object({ type: z.literal('file-modified'), label: z.string(), path: z.string() }),
  z.object({
    type: z.literal('file-names-commit'),
    label: z.string(),
    /** The file the learner writes the hash into. */
    path: z.string(),
    /** First line of the message of the commit they must find. */
    message: z.string(),
  }),
  z.object({ type: z.literal('branch-exists'), label: z.string(), branch: z.string() }),
  z.object({ type: z.literal('branch-absent'), label: z.string(), branch: z.string() }),
  /** HEAD is attached to this branch (not detached). */
  z.object({ type: z.literal('head-on-branch'), label: z.string(), branch: z.string() }),
  /** A commit with this message (first line) is in the branch's history. */
  z.object({
    type: z.literal('branch-contains'),
    label: z.string(),
    branch: z.string(),
    message: z.string(),
  }),
  z.object({
    type: z.literal('branch-lacks'),
    label: z.string(),
    branch: z.string(),
    message: z.string(),
  }),
  /** `branch` has at least one commit that `of` does not have. */
  z.object({
    type: z.literal('branch-ahead'),
    label: z.string(),
    branch: z.string(),
    of: z.string(),
  }),
  /** `branch` points at the same commit as `of`, as after a fast-forward merge. */
  z.object({
    type: z.literal('branch-at'),
    label: z.string(),
    branch: z.string(),
    of: z.string(),
  }),
  /** The latest commit on `branch` is a merge commit (two parents). */
  z.object({ type: z.literal('merge-commit'), label: z.string(), branch: z.string() }),
  /** No merge, cherry-pick, revert or rebase is waiting for the learner. */
  z.object({ type: z.literal('no-merge-in-progress'), label: z.string() }),
  /** No merge commit anywhere in the branch's history: one straight line. */
  z.object({ type: z.literal('linear-history'), label: z.string(), branch: z.string() }),
  /** Nothing is saved in `git stash`. */
  z.object({ type: z.literal('stash-empty'), label: z.string() }),
  /** Neither the working copy nor the last commit of the file holds conflict markers. */
  z.object({ type: z.literal('no-conflict-markers'), label: z.string(), path: z.string() }),
]);

/**
 * A common slip, explained by Hedi: shown while goal number `goal` is broken although it held
 * at the start (for example "notes.txt is not staged" after `git add .`).
 */
export const mistakeSchema = z.object({
  goal: z.number().int().min(0),
  /** A command that makes this mistake from the start; tests check it really does. */
  example: z.string(),
  text: z.string().min(1),
});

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
    /**
     * Commands run before the learner starts, to build the starting repository. Each must
     * succeed, except a `git merge` that stops on a conflict, so a level can start mid-merge.
     */
    setup: z.array(z.string()).default([]),
  }),
  goals: z.array(goalSchema).min(1),
  /** Three tiers: a nudge, the concept, then the exact command. */
  hints: z.tuple([z.string(), z.string(), z.string()]),
  mistakes: z.array(mistakeSchema).default([]),
  /**
   * The first level after a lesson: the game shows the next command of `solution` to type, so
   * the learner succeeds once with help before solving levels alone.
   */
  guided: z.boolean().default(false),
  /** The ideal number of commands, for the second star. */
  par: z.number().int().min(1),
  /**
   * The same texts in other languages, keyed by language code ("ka"). `goals` holds the goal
   * labels in the same order as `goals` above.
   */
  translations: z
    .record(
      z.string(),
      z.object({
        title: z.string().min(1),
        goal: z.string().min(1),
        story: z.object({ intro: z.string(), outro: z.string() }),
        goals: z.array(z.string().min(1)),
        hints: z.tuple([z.string(), z.string(), z.string()]),
        /** The `mistakes` texts, in the same order. */
        mistakes: z.array(z.string().min(1)).default([]),
      }),
    )
    .default({}),
  /** A known solution; CI runs it to prove every level can be solved. */
  solution: z.array(z.string()).min(1),
});

export type Goal = z.infer<typeof goalSchema>;
export type Mistake = z.infer<typeof mistakeSchema>;
export type LevelTranslation = z.infer<typeof levelSchema>['translations'][string];
export type Level = z.infer<typeof levelSchema>;
