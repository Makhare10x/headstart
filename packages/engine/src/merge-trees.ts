import { diffTrees, hashBlob, type Run } from './core';
import { merge3 } from './merge3';
import type { ConflictKind, FileMap, GitRepo, Hash, TreeMap } from './types';

export interface TreeMergeLabels {
  /** Conflict marker label for our side, usually `HEAD`. */
  ours: string;
  /** Conflict marker label for their side, like `feature` or `4ca8647 (Fix typo)`. */
  theirs: string;
  /** How modify/delete conflicts name our side (`HEAD`) and theirs. */
  oursName?: string;
  theirsName?: string;
}

export interface TreeMerge {
  /** The staging area after the merge; unmerged paths keep "our" version. */
  index: TreeMap;
  /** Working-directory content to write per path (`undefined` deletes the file). */
  work: Record<string, string | undefined>;
  /** `Auto-merging` and `CONFLICT` lines, in Git's order. */
  notes: string[];
  conflicts: Record<string, ConflictKind>;
}

/**
 * Git's three-way merge of whole snapshots: a path changed on one side only takes that side;
 * a path changed on both sides is merged line by line with `merge3`, and may conflict.
 * Stores merged blobs; touches nothing else.
 */
export function mergeTrees(
  repo: GitRepo,
  base: TreeMap,
  ours: TreeMap,
  theirs: TreeMap,
  labels: TreeMergeLabels,
): TreeMerge {
  const read = (blob: Hash | undefined) => (blob === undefined ? '' : repo.blobs[blob]!);
  const paths = [...new Set([...Object.keys(ours), ...Object.keys(theirs)])].sort();
  const notes: string[] = [];
  const conflicts: Record<string, ConflictKind> = {};
  const index: TreeMap = { ...ours };
  const work: Record<string, string | undefined> = {};
  const oursName = labels.oursName ?? labels.ours;
  const theirsName = labels.theirsName ?? labels.theirs;

  for (const path of paths) {
    const o = ours[path];
    const t = theirs[path];
    const b = base[path];
    if (o === t || t === b) continue;
    if (o === b) {
      if (t === undefined) delete index[path];
      else index[path] = t;
      work[path] = t === undefined ? undefined : read(t);
      continue;
    }
    if (o === undefined || t === undefined) {
      const [gone, kept] = o === undefined ? [oursName, theirsName] : [theirsName, oursName];
      notes.push(
        `CONFLICT (modify/delete): ${path} deleted in ${gone} and modified in ${kept}.  Version ${kept} of ${path} left in tree.`,
      );
      conflicts[path] = o === undefined ? 'deleted-by-us' : 'deleted-by-them';
      work[path] = read(o ?? t);
      continue;
    }
    notes.push(`Auto-merging ${path}`);
    const merged = merge3(read(b), read(o), read(t), { ours: labels.ours, theirs: labels.theirs });
    if (merged.conflicts === 0) {
      const blob = hashBlob(merged.text);
      repo.blobs[blob] = merged.text;
      index[path] = blob;
      work[path] = merged.text;
      continue;
    }
    const kind = b === undefined ? 'add/add' : 'content';
    notes.push(`CONFLICT (${kind}): Merge conflict in ${path}`);
    conflicts[path] = b === undefined ? 'both-added' : 'both-modified';
    work[path] = merged.text;
  }
  return { index, work, notes, conflicts };
}

/**
 * Paths whose local changes the merge would overwrite: tracked files that differ from `ours`
 * (unless they already hold the merged result), and untracked files in the way.
 */
export function mergeBlockers(
  worktree: FileMap,
  ours: TreeMap,
  work: Record<string, string | undefined>,
): { blocked: string[]; untracked: string[] } {
  const blocked: string[] = [];
  const untracked: string[] = [];
  for (const path of Object.keys(work)) {
    const inWork = worktree[path];
    if (ours[path] === undefined) {
      if (inWork !== undefined && inWork !== work[path]) untracked.push(path);
    } else if (inWork === undefined || hashBlob(inWork) !== ours[path]) {
      if (inWork !== work[path]) blocked.push(path);
    }
  }
  return { blocked, untracked };
}

/** Writes a file into the working directory, or removes it, and reports it to the visualizer. */
export function writeWork(run: Run, path: string, content: string | undefined): void {
  const current = run.state.worktree[path];
  if (content === undefined) {
    if (current === undefined) return;
    delete run.state.worktree[path];
    run.emit({ type: 'file-deleted', path });
    return;
  }
  if (current === content) return;
  run.state.worktree[path] = content;
  run.emit({ type: 'file-written', path, created: current === undefined });
}

/** True when the staging area differs from `files` (Git: "Your index contains uncommitted changes"). */
export function indexDirty(repo: GitRepo, files: TreeMap): boolean {
  return diffTrees(files, repo.index).length > 0;
}
