import { diffTrees, type TreeChange } from './core';
import { changeSummary, countLineChanges, type LineCounts, type StatEntry } from './diff';
import type { Hash, TreeMap } from './types';

/** A file that moved: Git pairs a deleted path with an added one whose content is similar enough. */
export interface Rename {
  from: string;
  to: string;
  /** Similarity in percent, 50 to 100, as Git prints it (`rename a => b (100%)`). */
  score: number;
}

/** A change between two snapshots, with renames paired up. `path` is the new path of a rename. */
export type Change = TreeChange | { path: string; change: 'renamed'; from: string; score: number };

const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1);

/** Git's default: a pair counts as a rename from 50% similarity. */
const MIN_SCORE = 50;

/** Git compares content in chunks that end at a newline or after 64 bytes. */
function chunks(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const line of text.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
    for (let i = 0; i < line.length; i += 64) {
      const chunk = line.slice(i, i + 64);
      counts.set(chunk, (counts.get(chunk) ?? 0) + 1);
    }
  }
  return counts;
}

/**
 * How much of `before` survives in `after`, in percent, the way Git estimates it: the bytes of
 * the chunks both share, against the larger of the two files. Pairs whose sizes differ by more
 * than half score 0, as in Git.
 */
export function similarity(before: string, after: string): number {
  const max = Math.max(before.length, after.length);
  if (max === 0) return 0;
  const min = Math.min(before.length, after.length);
  if ((max - min) * 100 > max * (100 - MIN_SCORE)) return 0;
  const theirs = chunks(after);
  let copied = 0;
  for (const [chunk, count] of chunks(before)) {
    copied += chunk.length * Math.min(count, theirs.get(chunk) ?? 0);
  }
  return Math.floor((copied * 100) / max);
}

/**
 * Pairs deleted and added paths into renames, like Git's rename detection: identical content
 * first, then the most similar pairs. Empty files pair only when identical.
 */
export function detectRenames(
  before: TreeMap,
  after: TreeMap,
  read: (hash: Hash) => string,
  readAfter: (hash: Hash) => string = read,
): Rename[] {
  const changes = diffTrees(before, after);
  const deleted = changes.filter((c) => c.change === 'deleted').map((c) => c.path);
  const added = changes.filter((c) => c.change === 'added').map((c) => c.path);
  const renames: Rename[] = [];
  const used = new Set<string>();

  for (const to of added) {
    const same = deleted.filter((p) => !used.has(p) && before[p] === after[to]);
    // Like Git, prefer a source with the same file name.
    const from = same.find((p) => baseName(p) === baseName(to)) ?? same[0];
    if (from === undefined) continue;
    used.add(from).add(to);
    renames.push({ from, to, score: 100 });
  }

  const candidates: Rename[] = [];
  for (const to of added) {
    const text = readAfter(after[to]!);
    if (used.has(to) || text === '') continue;
    for (const from of deleted) {
      if (used.has(from) || read(before[from]!) === '') continue;
      const score = similarity(read(before[from]!), text);
      if (score >= MIN_SCORE) candidates.push({ from, to, score });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  for (const pair of candidates) {
    if (used.has(pair.from) || used.has(pair.to)) continue;
    used.add(pair.from).add(pair.to);
    renames.push(pair);
  }
  return renames;
}

/** Puts renames in place of their deleted and added halves, sorted by (new) path like Git. */
export function applyRenames(changes: TreeChange[], renames: Rename[]): Change[] {
  const paired = new Set(renames.flatMap((r) => [r.from, r.to]));
  const result: Change[] = changes.filter((c) => !paired.has(c.path));
  for (const r of renames)
    result.push({ path: r.to, change: 'renamed', from: r.from, score: r.score });
  return result.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

/** Every change from `before` to `after`, renames included. */
export function changesWithRenames(
  before: TreeMap,
  after: TreeMap,
  read: (hash: Hash) => string,
): Change[] {
  return applyRenames(diffTrees(before, after), detectRenames(before, after, read));
}

/**
 * Git's short form of a rename, sharing the common folders: `src/{a.js => b.js}`,
 * `{src => lib}/c.js`, or `a.txt => b.txt` when nothing is shared.
 */
export function renameLabel(from: string, to: string): string {
  let prefix = 0;
  for (let i = 0; i < Math.min(from.length, to.length) && from[i] === to[i]; i++) {
    if (from[i] === '/') prefix = i + 1;
  }
  // The suffix may reach back to the slash that ends the prefix, but no further.
  let suffix = 0;
  const stop = prefix > 0 ? prefix - 1 : 0;
  for (let i = from.length - 1, j = to.length - 1; i >= stop && j >= stop; i--, j--) {
    if (from[i] !== to[j]) break;
    if (from[i] === '/') suffix = from.length - i;
  }
  if (prefix + suffix === 0) return `${from} => ${to}`;
  const midFrom = from.slice(prefix, Math.max(prefix, from.length - suffix));
  const midTo = to.slice(prefix, Math.max(prefix, to.length - suffix));
  return `${from.slice(0, prefix)}{${midFrom} => ${midTo}}${from.slice(from.length - suffix)}`;
}

/** The numbers and lines Git prints after a commit or merge: stat rows, summary, modes. */
export function changeReport(
  changes: Change[],
  before: TreeMap,
  after: TreeMap,
  read: (hash: Hash) => string,
): { entries: StatEntry[]; summary: string; modes: string[] } {
  const total: LineCounts = { insertions: 0, deletions: 0 };
  const entries: StatEntry[] = [];
  const modes: string[] = [];
  for (const c of changes) {
    const from = c.change === 'renamed' ? c.from : c.path;
    const counts = countLineChanges(
      c.change === 'added' ? '' : read(before[from]!),
      c.change === 'deleted' ? '' : read(after[c.path]!),
    );
    total.insertions += counts.insertions;
    total.deletions += counts.deletions;
    const label = c.change === 'renamed' ? renameLabel(c.from, c.path) : c.path;
    entries.push({ path: label, ...counts });
    if (c.change === 'added') modes.push(` create mode 100644 ${c.path}`);
    if (c.change === 'deleted') modes.push(` delete mode 100644 ${c.path}`);
    if (c.change === 'renamed') modes.push(` rename ${label} (${c.score}%)`);
  }
  return { entries, summary: changeSummary(changes.length, total), modes };
}
