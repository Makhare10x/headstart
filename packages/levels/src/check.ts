import {
  getStatus,
  hasConflictMarkers,
  hashBlob,
  headCommit,
  type RepoState,
  reachableCommits,
} from '@headstart/engine';
import type { Goal, Mistake } from './schema';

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
    case 'commit-count': {
      if (!head) return false;
      const count = reachableCommits(repo, [head.hash]).length;
      return count >= goal.atLeast && (goal.atMost === undefined || count <= goal.atMost);
    }
    case 'file-committed':
      return head?.files[goal.path] !== undefined;
    case 'clean-worktree': {
      const status = getStatus(state)!;
      return (
        status.staged.length +
          status.unstaged.length +
          status.untracked.length +
          status.unmerged.length ===
        0
      );
    }
    case 'change-not-staged':
      return !getStatus(state)!.staged.some((c) => c.path === goal.path);
    case 'file-unchanged': {
      const committed = head?.files[goal.path];
      const content = state.worktree[goal.path];
      const inWork = content === undefined ? undefined : hashBlob(content);
      return repo.index[goal.path] === committed && inWork === committed;
    }
    case 'file-exists':
      return state.worktree[goal.path] !== undefined;
    case 'file-absent':
      return state.worktree[goal.path] === undefined;
    case 'file-contains':
      return state.worktree[goal.path]?.includes(goal.text) ?? false;
    case 'file-modified': {
      const content = state.worktree[goal.path];
      const inWork = content === undefined ? undefined : hashBlob(content);
      return inWork !== head?.files[goal.path];
    }
    case 'file-names-commit': {
      // Accepts the full hash or a prefix of 4+ characters that points at one commit only.
      const answer = state.worktree[goal.path]?.trim().toLowerCase() ?? '';
      if (!/^[0-9a-f]{4,40}$/.test(answer)) return false;
      const matches = Object.values(repo.commits).filter((c) => c.hash.startsWith(answer));
      return matches.length === 1 && matches[0]!.message.split('\n')[0] === goal.message;
    }
    case 'branch-exists':
      return repo.branches[goal.branch] !== undefined;
    case 'branch-absent':
      return repo.branches[goal.branch] === undefined;
    case 'head-on-branch':
      return repo.head.kind === 'branch' && repo.head.name === goal.branch;
    case 'branch-contains':
    case 'branch-lacks': {
      const tip = repo.branches[goal.branch];
      if (!tip) return false;
      const found = reachableCommits(repo, [tip]).some(
        (c) => c.message.split('\n')[0] === goal.message,
      );
      return goal.type === 'branch-contains' ? found : !found;
    }
    case 'branch-ahead': {
      const tip = repo.branches[goal.branch];
      const other = repo.branches[goal.of];
      if (!tip || !other) return false;
      const theirs = new Set(reachableCommits(repo, [other]).map((c) => c.hash));
      return reachableCommits(repo, [tip]).some((c) => !theirs.has(c.hash));
    }
    case 'branch-at': {
      const tip = repo.branches[goal.branch];
      return tip !== undefined && tip === repo.branches[goal.of];
    }
    case 'merge-commit': {
      const tip = repo.branches[goal.branch];
      return tip !== undefined && repo.commits[tip]!.parents.length === 2;
    }
    case 'no-merge-in-progress':
      return repo.merge === undefined && repo.sequence === undefined;
    case 'linear-history': {
      const tip = repo.branches[goal.branch];
      return tip !== undefined && reachableCommits(repo, [tip]).every((c) => c.parents.length < 2);
    }
    case 'stash-empty':
      return (repo.stash ?? []).length === 0;
    case 'no-conflict-markers': {
      const blob = head?.files[goal.path];
      const committed = blob === undefined ? '' : (repo.blobs[blob] ?? '');
      return !hasConflictMarkers(state.worktree[goal.path] ?? '') && !hasConflictMarkers(committed);
    }
  }
}

export function checkGoals(state: RepoState, goals: Goal[]): boolean[] {
  return goals.map((goal) => checkGoal(state, goal));
}

/**
 * The mistake to explain now: the first one whose goal held at the start but is broken now.
 * `atStart` and `now` are `checkGoals` results for the starting and the current repository.
 */
export function findMistake(
  mistakes: Mistake[],
  atStart: boolean[],
  now: boolean[],
): Mistake | undefined {
  return mistakes.find((m) => atStart[m.goal] === true && now[m.goal] === false);
}
