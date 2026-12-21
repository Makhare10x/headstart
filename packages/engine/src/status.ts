import { diffTrees, headFiles, type TreeChange, worktreeTree } from './core';
import { detectRenames, type Rename } from './renames';
import type { ConflictKind, RepoState } from './types';

export interface RepoStatus {
  /** Changes between the last commit and the staging area ("Changes to be committed"). */
  staged: TreeChange[];
  /** Staged deletions and additions that Git pairs up as renames, as `git status` shows them. */
  renamed: Rename[];
  /** Changes between the staging area and the working directory, for tracked files only. */
  unstaged: TreeChange[];
  /** Files in the working directory that Git does not track yet. */
  untracked: string[];
  /** Paths a merge left in conflict, sorted; they appear in no other list. */
  unmerged: { path: string; kind: ConflictKind }[];
}

/** The three-way comparison behind `git status`. Returns `null` outside a repository. */
export function getStatus(state: RepoState): RepoStatus | null {
  const repo = state.git;
  if (!repo) return null;
  const conflicts = repo.merge?.conflicts ?? {};
  const settled = (c: TreeChange) => conflicts[c.path] === undefined;
  const work = worktreeTree(state.worktree);
  const staged = diffTrees(headFiles(repo), repo.index).filter(settled);
  const unstaged: TreeChange[] = [];
  const untracked: string[] = [];
  for (const change of diffTrees(repo.index, work).filter(settled)) {
    if (change.change === 'added') untracked.push(change.path);
    else unstaged.push(change);
  }
  const unmerged = Object.keys(conflicts)
    .sort()
    .map((path) => ({ path, kind: conflicts[path]! }));
  const head = headFiles(repo);
  const renamed = detectRenames(
    Object.fromEntries(
      staged.filter((c) => c.change === 'deleted').map((c) => [c.path, head[c.path]!]),
    ),
    Object.fromEntries(
      staged.filter((c) => c.change === 'added').map((c) => [c.path, repo.index[c.path]!]),
    ),
    (hash) => repo.blobs[hash]!,
  );
  return { staged, renamed, unstaged, untracked, unmerged };
}

export function isClean(status: RepoStatus): boolean {
  return (
    status.staged.length === 0 &&
    status.unstaged.length === 0 &&
    status.untracked.length === 0 &&
    status.unmerged.length === 0
  );
}
