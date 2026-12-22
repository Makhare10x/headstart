import type { RepoState } from '@headstart/engine';
import type { TerminalEntry } from '@headstart/terminal';

/**
 * Progress saved in the learner's browser: which levels are done, with how many stars, and the
 * work in progress on each level, so leaving a level and coming back picks up where they were.
 * Everything here is plain data and pure functions except the small storage helpers at the end.
 */

export type Stars = 1 | 2 | 3;

export interface LevelResult {
  stars: Stars;
  /** Fewest commands used to solve the level. */
  best: number;
}

export interface Progress {
  levels: Record<string, LevelResult>;
}

export const EMPTY_PROGRESS: Progress = { levels: {} };

/**
 * One star for solving, one for staying within par, one for solving without hints.
 */
export function starsFor(commands: number, par: number, hintsUsed: number): Stars {
  return (1 + (commands <= par ? 1 : 0) + (hintsUsed === 0 ? 1 : 0)) as Stars;
}

/** Keeps the best of the old and new results: most stars, fewest commands. */
export function recordResult(progress: Progress, id: string, result: LevelResult): Progress {
  const old = progress.levels[id];
  const merged: LevelResult = old
    ? {
        stars: Math.max(old.stars, result.stars) as Stars,
        best: Math.min(old.best, result.best),
      }
    : result;
  if (old && old.stars === merged.stars && old.best === merged.best) return progress;
  return { ...progress, levels: { ...progress.levels, [id]: merged } };
}

export const isDone = (progress: Progress, id: string): boolean => id in progress.levels;

/**
 * The first stop is always open; every other one opens when the stop before it is done. A stop
 * added to the road later (like a new lesson) is open too when any stop after it is done, so
 * learners never find a lock between levels they already finished.
 */
export function isUnlocked(progress: Progress, ids: readonly string[], id: string): boolean {
  const i = ids.indexOf(id);
  if (i <= 0) return i === 0;
  return (
    isDone(progress, id) ||
    isDone(progress, ids[i - 1] as string) ||
    ids.slice(i + 1).some((later) => isDone(progress, later))
  );
}

/** The level to play next: the first one not done yet, or the last one when all are done. */
export function currentLevel(progress: Progress, ids: readonly string[]): string | undefined {
  return ids.find((id) => !isDone(progress, id)) ?? ids[ids.length - 1];
}

export function totalStars(progress: Progress, ids: readonly string[]): number {
  return ids.reduce((sum, id) => sum + (progress.levels[id]?.stars ?? 0), 0);
}

/** Reads saved progress, ignoring anything that does not look like it. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return EMPTY_PROGRESS;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || !('levels' in data)) return EMPTY_PROGRESS;
    const levels: Record<string, LevelResult> = {};
    for (const [id, value] of Object.entries((data as Progress).levels ?? {})) {
      const { stars, best } = (value ?? {}) as Partial<LevelResult>;
      if (
        typeof stars === 'number' &&
        stars >= 1 &&
        stars <= 3 &&
        typeof best === 'number' &&
        best >= 0
      ) {
        levels[id] = { stars: Math.round(stars) as Stars, best };
      }
    }
    return { levels };
  } catch {
    return EMPTY_PROGRESS;
  }
}

/** A level (or the sandbox) as the learner left it. */
export interface Session {
  v: typeof SESSION_VERSION;
  repo: RepoState;
  entries: TerminalEntry[];
  commandCount: number;
  hintsShown: number;
}

/** Bump when RepoState changes shape, so old saves are dropped instead of breaking the game. */
export const SESSION_VERSION = 1;
/** Older terminal lines are dropped to keep the save small. */
export const MAX_SAVED_ENTRIES = 80;

export function parseSession(raw: string | null): Session | undefined {
  if (!raw) return undefined;
  try {
    const data = JSON.parse(raw) as Partial<Session>;
    if (
      data.v !== SESSION_VERSION ||
      !data.repo ||
      typeof data.repo.worktree !== 'object' ||
      !Array.isArray(data.entries) ||
      typeof data.commandCount !== 'number' ||
      typeof data.hintsShown !== 'number'
    ) {
      return undefined;
    }
    return data as Session;
  } catch {
    return undefined;
  }
}

export function serializeSession(session: Omit<Session, 'v'>): string {
  return JSON.stringify({
    ...session,
    v: SESSION_VERSION,
    entries: session.entries.slice(-MAX_SAVED_ENTRIES),
  });
}

// Browser storage. Every access is guarded: private windows and blocked storage throw.

const PROGRESS_KEY = 'hs-progress-v1';
export const sessionKey = (id: string) => `hs-session-${id}`;

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage is full or blocked; the game still works, it just forgets.
  }
}

const listeners = new Set<() => void>();
let cached: { raw: string | null; progress: Progress } | undefined;

export function loadProgress(): Progress {
  const raw = read(PROGRESS_KEY);
  if (!cached || cached.raw !== raw) cached = { raw, progress: parseProgress(raw) };
  return cached.progress;
}

function saveProgress(progress: Progress): void {
  write(PROGRESS_KEY, JSON.stringify(progress));
  for (const listener of listeners) listener();
}

export function saveResult(id: string, result: LevelResult): void {
  const before = loadProgress();
  const after = recordResult(before, id, result);
  if (after !== before) saveProgress(after);
}

/** Forgets every result and every level in progress. */
export function clearProgress(ids: readonly string[]): void {
  for (const id of ids) write(sessionKey(id), null);
  saveProgress(EMPTY_PROGRESS);
}

/** For useSyncExternalStore: also hears changes made in other tabs. */
export function subscribeProgress(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === PROGRESS_KEY || event.key === null) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

/** Whether any of these levels has work in progress saved. */
export const hasSavedWork = (ids: readonly string[]): boolean =>
  ids.some((id) => read(sessionKey(id)) !== null);

export const loadSession = (key: string): Session | undefined => parseSession(read(key));
export const saveSession = (key: string, session: Omit<Session, 'v'>): void =>
  write(key, serializeSession(session));
export const clearSession = (key: string): void => write(key, null);
