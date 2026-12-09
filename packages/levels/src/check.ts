import { getStatus, headCommit, reachableCommits, type RepoState } from '@headstart/engine';
import type { Goal } from './schema';

/** Whether the repository meets one goal. Checks the result, never the exact commands typed. */
export function checkGoal(state: RepoState, goal: Goal): boolean {
  const repo = state.git;
  if (!repo) return false;
  const head = headCommit(repo);
  switch (goal.type) {
    case 'repo-initialized':
      return true;
    case 'file-staged':
      return getStatus(state)!.staged.some((c) => c.path === goal.path);
    case 'file-not-staged':
      return (
        !getStatus(state)!.staged.some((c) => c.path === goal.path) &&
        head?.files[goal.path] === undefined
      );
    case 'commit-count':
      return head !== null && reachableCommits(repo, [head.hash]).length >= goal.atLeast;
    case 'file-committed':
      return head?.files[goal.path] !== undefined;
    case 'clean-worktree': {
      const status = getStatus(state)!;
      return status.staged.length + status.unstaged.length + status.untracked.length === 0;
    }
  }
}

export function checkGoals(state: RepoState, goals: Goal[]): boolean[] {
  return goals.map((goal) => checkGoal(state, goal));
}
