import {
  DEFAULT_BRANCH,
  type EngineEvent,
  getStatus,
  type Hash,
  hashBlob,
  headCommit,
  type RepoState,
  reachableCommits,
  shortHash,
} from '@headstart/engine';
import { createTranslator, type useTranslations } from 'next-intl';
import en from '@/messages/en.json';

/** A translator for one part of the messages, from `useTranslations` or `createTranslator`. */
type Translate<N extends 'scene' | 'events'> = ReturnType<typeof useTranslations<N>>;

const english = <N extends 'scene' | 'events'>(namespace: N) =>
  createTranslator({ locale: 'en', messages: en, namespace }) as unknown as Translate<N>;

/** How the working copy of a file compares with the staging area. */
export type WorkState = 'untracked' | 'modified' | 'deleted' | 'conflict' | 'clean';
/** What is staged for a file, compared with the last commit. */
export type StagedState = 'added' | 'modified' | 'deleted' | 'renamed' | null;

export interface SceneFile {
  path: string;
  work: WorkState;
  staged: StagedState;
  /** The old path of a staged rename. */
  from?: string;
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
  /** Palette slot of the branch that owns this lane. */
  color: number;
}

export interface SceneBranch {
  name: string;
  hash: Hash;
  lane: number;
  /** Palette slot; stable for a name, so a branch keeps its colour between commands. */
  color: number;
}

export interface SceneModel {
  initialized: boolean;
  files: SceneFile[];
  commits: SceneCommit[];
  branches: SceneBranch[];
  /** One row per lane, named after the branch that owns it. */
  lanes: { name: string; color: number }[];
  head: { branch: string | null; hash: Hash | null; detached: boolean };
  /** Number of staged changes: these will become the next commit. */
  stagedCount: number;
  /** A merge waiting for `git commit`: the commit being merged in and the paths still in conflict. */
  merge: { hash: Hash; conflicts: string[] } | null;
}

/** Number of branch colours in the palette. Slot 0 is reserved for the default branch. */
export const PALETTE_SIZE = 6;

/** Stable colour slot for a branch name. */
export function branchColor(name: string): number {
  if (name === DEFAULT_BRANCH) return 0;
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return 1 + (h % (PALETTE_SIZE - 1));
}

function sceneFiles(state: RepoState): SceneFile[] {
  const status = getStatus(state);
  if (!status) {
    return Object.keys(state.worktree)
      .sort()
      .map((path) => ({ path, work: 'untracked', staged: null }));
  }
  const repo = state.git!;
  const files = new Map<string, SceneFile>();
  const paths = new Set([
    ...Object.keys(state.worktree),
    ...Object.keys(repo.index),
    ...Object.keys(headCommit(repo)?.files ?? {}),
  ]);
  for (const path of paths) {
    const inWork = state.worktree[path];
    const indexed = repo.index[path];
    let work: WorkState = 'clean';
    if (indexed === undefined) work = inWork === undefined ? 'clean' : 'untracked';
    else if (inWork === undefined) work = 'deleted';
    else if (hashBlob(inWork) !== indexed) work = 'modified';
    files.set(path, { path, work, staged: null });
  }
  for (const c of status.staged) files.get(c.path)!.staged = c.change;
  // A rename shows as one file with its old name, not as a deleted file and a new one.
  for (const r of status.renamed) {
    const old = files.get(r.from)!;
    if (old.work === 'clean') files.delete(r.from);
    else old.staged = null;
    Object.assign(files.get(r.to)!, { staged: 'renamed', from: r.from });
  }
  for (const u of status.unmerged) {
    files.set(u.path, { path: u.path, work: 'conflict', staged: null });
  }
  return [...files.values()].sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * Turns the repository into positions for the visualizer. Lanes stay stable between commands:
 * the default branch keeps lane 0 and other branches keep the order of their names.
 */
export function buildScene(state: RepoState): SceneModel {
  const repo = state.git;
  const files = sceneFiles(state);
  const stagedCount = files.filter((f) => f.staged !== null).length;
  if (!repo) {
    return {
      initialized: false,
      files,
      commits: [],
      branches: [],
      lanes: [],
      head: { branch: null, hash: null, detached: false },
      stagedCount,
      merge: null,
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
  const laneColor: number[] = [];
  const laneName: string[] = [];
  const branchLane = new Map<string, number>();
  const walk = (tip: Hash, color: number, name: string): number => {
    const existing = laneOf.get(tip);
    if (existing !== undefined) return existing;
    const lane = laneColor.length;
    laneColor.push(color);
    laneName.push(name);
    let hash: Hash | undefined = tip;
    while (hash && !laneOf.has(hash)) {
      laneOf.set(hash, lane);
      hash = repo.commits[hash]!.parents[0];
    }
    return lane;
  };
  for (const name of branchNames) {
    branchLane.set(name, walk(repo.branches[name]!, branchColor(name), name));
  }
  if (head) walk(head.hash, PALETTE_SIZE, 'detached HEAD');

  const commits = ordered.map((c, x) => {
    const lane = laneOf.get(c.hash) ?? 0;
    return {
      hash: c.hash,
      short: shortHash(c.hash),
      subject: c.message.split('\n')[0]!,
      parents: c.parents,
      x,
      lane,
      color: laneColor[lane] ?? 0,
    };
  });

  return {
    initialized: true,
    files,
    commits,
    branches: branchNames.map((name) => ({
      name,
      hash: repo.branches[name]!,
      lane: branchLane.get(name)!,
      color: branchColor(name),
    })),
    lanes:
      laneName.length > 0
        ? laneName.map((name, i) => ({ name, color: laneColor[i]! }))
        : repo.head.kind === 'branch'
          ? [{ name: repo.head.name, color: branchColor(repo.head.name) }]
          : [],
    head: {
      branch: repo.head.kind === 'branch' ? repo.head.name : null,
      hash: head?.hash ?? null,
      detached: repo.head.kind === 'detached',
    },
    stagedCount,
    merge: repo.merge
      ? { hash: repo.merge.head, conflicts: Object.keys(repo.merge.conflicts).sort() }
      : null,
  };
}

/** A plain-language summary of the repository, for screen readers. */
export function describeScene(scene: SceneModel, t = english('scene')): string {
  if (!scene.initialized) return t('notRepo');
  const parts: string[] = [];
  parts.push(
    scene.head.detached
      ? t('headDetached', { hash: scene.head.hash?.slice(0, 7) ?? '' })
      : t('headOn', { branch: scene.head.branch ?? '' }),
  );
  parts.push(
    scene.commits.length === 0
      ? t('noCommits')
      : t('commits', {
          count: scene.commits.length,
          subject: scene.commits[scene.commits.length - 1]!.subject,
        }),
  );
  if (scene.branches.length > 1) {
    parts.push(t('branches', { list: scene.branches.map((b) => b.name).join(', ') }));
  }
  const changed = scene.files.filter((f) => f.work !== 'clean').length;
  parts.push(t('files', { changed, staged: scene.stagedCount }));
  if (scene.merge && scene.merge.conflicts.length > 0) {
    parts.push(t('merging', { count: scene.merge.conflicts.length }));
  }
  return parts.join(' ');
}

/** A short caption for what the last command did, shown over the graph. */
export function describeEvents(events: EngineEvent[], t = english('events')): string | null {
  for (const e of events) {
    if (e.type === 'branch-created' && events.some((x) => x.type === 'head-moved')) {
      return t('branchAndSwitch', { name: e.name });
    }
  }
  for (const e of [...events].reverse()) {
    switch (e.type) {
      case 'repo-initialized':
        return e.reinitialized ? t('reinitialized') : t('initialized', { branch: e.branch });
      case 'merge-fast-forward':
        return t('fastForward', { branch: e.branch ?? 'HEAD', hash: shortHash(e.to) });
      case 'merge-conflict':
        return t('conflict', {
          name: e.merged,
          count: e.paths.length,
        });
      case 'conflict-resolved':
        return t('resolved', { path: e.path });
      case 'merge-aborted':
        return t('mergeAborted');
      case 'commit-created':
        if (e.parents.length > 1) return t('mergeCommit', { hash: shortHash(e.hash) });
        return e.replaces
          ? t('amended', { old: shortHash(e.replaces), hash: shortHash(e.hash) })
          : t('commit', { hash: shortHash(e.hash) });
      case 'branch-created':
        return t('branch', { name: e.name, hash: shortHash(e.hash) });
      case 'branch-deleted':
        return t('branchDeleted', { name: e.name });
      case 'head-moved':
        return e.detached
          ? t('headDetached', { hash: e.to })
          : t('headMoved', { from: e.from, to: e.to });
      case 'file-unstaged':
        return t('unstaged', { path: e.path });
      case 'file-restored':
        return t('restored', { path: e.path });
      case 'file-removed':
        return t(e.cached ? 'removedCached' : 'removed', { path: e.path });
      case 'file-moved':
        return t('moved', { from: e.from, to: e.to });
    }
  }
  return null;
}
