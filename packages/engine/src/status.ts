import { diffTrees, headFiles, worktreeTree, type TreeChange } from './core';
import type { RepoState } from './types';

export interface RepoStatus {
  /** Changes between the last commit and the staging area ("Changes to be committed"). */
  staged: TreeChange[];
  /** Changes between the staging area and the working directory, for tracked files only. */
  unstaged: TreeChange[];
  /** Files in the working directory that Git does not track yet. */
  untracked: string[];
}

/** The three-way comparison behind `git status`. Returns `null` outside a repository. */
export function getStatus(state: RepoState): RepoStatus | null {
  const repo = state.git;
  if (!repo) return null;
  const work = worktreeTree(state.worktree);
  const staged = diffTrees(headFiles(repo), repo.index);
  const unstaged: TreeChange[] = [];
  const untracked: string[] = [];
  for (const change of diffTrees(repo.index, work)) {
    if (change.change === 'added') untracked.push(change.path);
    else unstaged.push(change);
  }
  return { staged, unstaged, untracked };
}

export function isClean(status: RepoStatus): boolean {
  return (
    status.staged.length === 0 && status.unstaged.length === 0 && status.untracked.length === 0
  );
}
