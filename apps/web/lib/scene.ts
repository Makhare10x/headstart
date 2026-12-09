import {
  getStatus,
  headCommit,
  reachableCommits,
  shortHash,
  DEFAULT_BRANCH,
  type Hash,
  type RepoState,
} from '@headstart/engine';

export type Zone = 'working' | 'staging' | 'repository';
export type FileState = 'untracked' | 'modified' | 'deleted' | 'staged' | 'committed';

export interface SceneFile {
  path: string;
  zone: Zone;
  state: FileState;
}

export interface SceneCommit {
  hash: Hash;
  short: string;
  subject: string;
  parents: Hash[];
  /** Column: 0 is the oldest commit. */
  x: number;
  /** Row: 0 is the main lane; other branches get their own lanes. */
  lane: number;
}

export interface SceneBranch {
  name: string;
  hash: Hash;
  lane: number;
}

export interface SceneModel {
  initialized: boolean;
  files: SceneFile[];
  commits: SceneCommit[];
  branches: SceneBranch[];
  head: { branch: string | null; hash: Hash | null; detached: boolean };
}

/** Where each file card sits: the zone where its newest version waits. */
function sceneFiles(state: RepoState): SceneFile[] {
  const status = getStatus(state);
  if (!status) {
    return Object.keys(state.worktree)
      .sort()
      .map((path) => ({ path, zone: 'working', state: 'untracked' }));
  }
  const files = new Map<string, SceneFile>();
  const repo = state.git!;
  for (const path of Object.keys(headCommit(repo)?.files ?? {})) {
    files.set(path, { path, zone: 'repository', state: 'committed' });
  }
  for (const c of status.staged) {
    files.set(c.path, { path: c.path, zone: 'staging', state: 'staged' });
  }
  for (const c of status.unstaged) {
    files.set(c.path, {
      path: c.path,
      zone: 'working',
      state: c.change === 'deleted' ? 'deleted' : 'modified',
    });
  }
  for (const path of status.untracked)
    files.set(path, { path, zone: 'working', state: 'untracked' });
  return [...files.values()].sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * Turns the repository into positions for the visualizer. Lanes stay stable between commands:
 * the default branch keeps lane 0 and other branches keep the order of their names.
 */
export function buildScene(state: RepoState): SceneModel {
  const repo = state.git;
  if (!repo) {
    return {
      initialized: false,
      files: sceneFiles(state),
      commits: [],
      branches: [],
      head: { branch: null, hash: null, detached: false },
    };
  }

  const head = headCommit(repo);
  const tips = Object.values(repo.branches);
  if (head) tips.push(head.hash);
  const ordered = reachableCommits(repo, tips).reverse();

  const branchNames = Object.keys(repo.branches).sort((a, b) =>
    a === DEFAULT_BRANCH ? -1 : b === DEFAULT_BRANCH ? 1 : a.localeCompare(b),
  );
  const laneOf = new Map<Hash, number>();
  const branchLane = new Map<string, number>();
  let nextLane = 0;
  const walk = (tip: Hash): number => {
    const lane = laneOf.get(tip) ?? nextLane;
    let used = false;
    let hash: Hash | undefined = tip;
    while (hash && !laneOf.has(hash)) {
      laneOf.set(hash, lane);
      used = true;
      hash = repo.commits[hash]!.parents[0];
    }
    if (used && lane === nextLane) nextLane++;
    return lane;
  };
  for (const name of branchNames) branchLane.set(name, walk(repo.branches[name]!));
  if (head) walk(head.hash);

  const commits = ordered.map((c, x) => ({
    hash: c.hash,
    short: shortHash(c.hash),
    subject: c.message.split('\n')[0]!,
    parents: c.parents,
    x,
    lane: laneOf.get(c.hash) ?? 0,
  }));

  return {
    initialized: true,
    files: sceneFiles(state),
    commits,
    branches: branchNames.map((name) => ({
      name,
      hash: repo.branches[name]!,
      lane: branchLane.get(name)!,
    })),
    head: {
      branch: repo.head.kind === 'branch' ? repo.head.name : null,
      hash: head?.hash ?? null,
      detached: repo.head.kind === 'detached',
    },
  };
}

/** A plain-language summary of the repository, for screen readers and the 2D view. */
export function describeScene(scene: SceneModel): string {
  if (!scene.initialized) return 'This folder is not a Git repository yet.';
  const parts: string[] = [];
  parts.push(
    scene.head.detached
      ? `HEAD is detached at commit ${scene.head.hash?.slice(0, 7)}.`
      : `HEAD is on branch ${scene.head.branch}.`,
  );
  parts.push(
    scene.commits.length === 0
      ? 'There are no commits yet.'
      : `${scene.commits.length} commit${scene.commits.length === 1 ? '' : 's'}; the latest is "${scene.commits[scene.commits.length - 1]!.subject}".`,
  );
  const count = (zone: Zone) => scene.files.filter((f) => f.zone === zone).length;
  parts.push(
    `${count('working')} file(s) changed in the working directory, ${count('staging')} staged.`,
  );
  return parts.join(' ');
}
