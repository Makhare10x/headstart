import {
  DEFAULT_BRANCH,
  diffTrees,
  type EngineEvent,
  getStatus,
  type Hash,
  hashBlob,
  headCommit,
  type Operation,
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
  /** For a revert commit: the commit it undoes, when that commit is in the graph. */
  reverts?: Hash;
}

/** One saved `git stash` entry, newest first. */
export interface SceneStash {
  /** `stash@{0}` and so on. */
  name: string;
  message: string;
  /** Paths the entry holds. */
  paths: string[];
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
  /**
   * An operation waiting for the learner: a merge (the commit being merged in), a cherry-pick,
   * revert or rebase step (the commit being copied or undone), or a stash pop with conflicts.
   */
  merge: { kind: Operation; hash: Hash; conflicts: string[] } | null;
  /** A rebase in progress: the branch being moved and how many commits are left. */
  rebase: { branch: string | null; left: number } | null;
  stash: SceneStash[];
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
      rebase: null,
      stash: [],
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

  const shown = new Set(ordered.map((c) => c.hash));
  const commits = ordered.map((c, x): SceneCommit => {
    const lane = laneOf.get(c.hash) ?? 0;
    const reverted = /^This reverts commit ([0-9a-f]{40})/m.exec(c.message)?.[1];
    return {
      hash: c.hash,
      short: shortHash(c.hash),
      subject: c.message.split('\n')[0]!,
      parents: c.parents,
      x,
      lane,
      color: laneColor[lane] ?? 0,
      ...(reverted && shown.has(reverted) ? { reverts: reverted } : {}),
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
      ? {
          kind: repo.merge.kind ?? 'merge',
          hash: repo.merge.head,
          conflicts: Object.keys(repo.merge.conflicts).sort(),
        }
      : null,
    rebase:
      repo.sequence?.kind === 'rebase'
        ? { branch: repo.sequence.branch ?? null, left: repo.sequence.todo.length }
        : null,
    stash: (repo.stash ?? []).map((entry, i) => ({
      name: `stash@{${i}}`,
      message: entry.message,
      paths: [
        ...new Set([
          ...diffTrees(repo.commits[entry.base]?.files ?? {}, entry.worktree).map((c) => c.path),
          ...Object.keys(entry.untracked),
        ]),
      ].sort(),
    })),
  };
}

/** ICU select keys cannot hold a hyphen, so messages choose on `cherry_pick`. */
const selectKey = (operation: string) => operation.replace('-', '_');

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
    parts.push(
      scene.merge.kind === 'merge'
        ? t('merging', { count: scene.merge.conflicts.length })
        : t('waiting', {
            operation: selectKey(scene.merge.kind),
            count: scene.merge.conflicts.length,
          }),
    );
  }
  if (scene.rebase) parts.push(t('rebasing', { count: scene.rebase.left }));
  if (scene.stash.length > 0) parts.push(t('stashed', { count: scene.stash.length }));
  return parts.join(' ');
}

/** New commit to the commit it copies, for the last command's cherry-picks and rebase steps. */
export function copyOrigins(events: EngineEvent[]): Map<Hash, Hash> {
  const origins = new Map<Hash, Hash>();
  for (const e of events) {
    if (e.type === 'commit-created' && e.copies) origins.set(e.hash, e.copies);
  }
  return origins;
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
      case 'reset':
        if (e.from === e.to) return t('resetFiles', { mode: e.mode });
        return t('reset', {
          mode: e.mode,
          branch: e.branch ?? 'HEAD',
          hash: e.to ? shortHash(e.to) : '',
        });
      case 'pick-conflict':
        return t('pickConflict', {
          operation: selectKey(e.operation),
          hash: shortHash(e.hash),
          count: e.paths.length,
        });
      case 'operation-aborted':
        return t('operationAborted', { operation: selectKey(e.operation) });
      case 'rebase-finished':
        return t('rebased', { branch: e.branch ?? 'HEAD', onto: shortHash(e.onto) });
      case 'stash-saved':
        return t('stashSaved', { count: e.paths.length });
      case 'stash-applied':
        if (e.conflicts.length > 0) return t('stashConflict', { count: e.conflicts.length });
        return t(e.dropped ? 'stashPopped' : 'stashApplied', { count: e.paths.length });
      case 'stash-dropped':
        return e.index === null ? t('stashCleared') : t('stashDropped', { index: e.index });
      case 'commit-created':
        if (e.parents.length > 1) return t('mergeCommit', { hash: shortHash(e.hash) });
        if (e.reverts) {
          return t('reverted', { hash: shortHash(e.hash), old: shortHash(e.reverts) });
        }
        if (e.copies) return t('copied', { hash: shortHash(e.hash), old: shortHash(e.copies) });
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
