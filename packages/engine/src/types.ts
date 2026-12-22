/** A full 40-character hexadecimal object id, as in real Git. */
export type Hash = string;

/** A flat snapshot of files: path (like `src/app.js`) to content. */
export type FileMap = Record<string, string>;

/** A flat snapshot of tracked files: path to blob hash. */
export type TreeMap = Record<string, Hash>;

export interface Person {
  name: string;
  email: string;
}

export interface Commit {
  hash: Hash;
  /** Hash of the snapshot; equal trees mean equal content. */
  tree: Hash;
  /** Every tracked path in this commit, mapped to its blob hash. */
  files: TreeMap;
  parents: Hash[];
  message: string;
  author: Person;
  /** When the change was first written, in seconds since the Unix epoch (UTC). Kept by `--amend`. */
  authoredAt: number;
  /** When this commit object was made; decides `git log` order. */
  committedAt: number;
}

export type Head = { kind: 'branch'; name: string } | { kind: 'detached'; hash: Hash };

export interface ReflogEntry {
  from: Hash | null;
  to: Hash;
  message: string;
}

export interface GitRepo {
  /** Blob store: hash to file content. */
  blobs: Record<Hash, string>;
  commits: Record<Hash, Commit>;
  /** Local branches: name to commit hash. A branch with no commits yet is absent. */
  branches: Record<string, Hash>;
  head: Head;
  /** The staging area: path to blob hash. */
  index: TreeMap;
  /** Where HEAD has been, newest last. */
  reflog: ReflogEntry[];
  /**
   * Set while a merge, cherry-pick, revert, rebase step or stash apply has stopped to let the
   * learner fix conflicts (Git's `MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REVERT_HEAD`).
   */
  merge?: MergeInProgress;
  /** Commits a cherry-pick, revert or rebase still has to replay (Git's sequencer). */
  sequence?: Sequence;
  /** Saved changes, newest first (`stash@{0}` is the first). */
  stash?: StashEntry[];
}

/** The operation that stopped on a conflict. A missing kind means a merge (older saved games). */
export type Operation = 'merge' | 'cherry-pick' | 'revert' | 'rebase' | 'stash';

/** A cherry-pick, revert or rebase with more commits to go. */
export interface Sequence {
  kind: 'cherry-pick' | 'revert' | 'rebase';
  /** Commits still to replay, in order. The one that stopped is not included. */
  todo: Hash[];
  /** Commits already replayed or tried, in order (the one that stopped is last). */
  done: Hash[];
  /** Where HEAD was before the operation, for `--abort`. */
  origHead: Hash;
  /** Rebase only: the branch being rebased (`null` for a detached HEAD). */
  branch?: string | null;
  /** Rebase only: the commit the branch is rebased onto. */
  onto?: Hash;
  /** Revert only: the `-m` parent number for merge commits. */
  mainline?: number;
}

/** One `git stash` entry. Its files are blob hashes; the blobs live in `blobs`. */
export interface StashEntry {
  /** The id real Git would give the stash commit, printed by `git stash drop`. */
  hash: Hash;
  /** The text after `stash@{n}: `, like `WIP on main: 1a2b3c4 Add title`. */
  message: string;
  /** The commit HEAD pointed at when the changes were saved. */
  base: Hash;
  /** The staging area at that moment. */
  index: TreeMap;
  /** Tracked working-directory files at that moment. */
  worktree: TreeMap;
  /** Untracked files saved with `-u`. */
  untracked: TreeMap;
}

/** How a path ended up unmerged, as `git status` names it. */
export type ConflictKind = 'both-modified' | 'both-added' | 'deleted-by-us' | 'deleted-by-them';

/** A merge (or cherry-pick, revert, rebase step, stash apply) waiting for the learner. */
export interface MergeInProgress {
  /** What stopped; absent means `merge`. */
  kind?: Operation;
  /**
   * The commit being merged in (`MERGE_HEAD`), picked or reverted (`CHERRY_PICK_HEAD`,
   * `REVERT_HEAD`, the rebase step), or the stash's base commit.
   */
  head: Hash;
  /** The "theirs" side of the conflict when it is not `head`'s files (a revert, a stash). */
  theirs?: TreeMap;
  /** Where HEAD was before the merge (`ORIG_HEAD`), for `--abort`. */
  origHead: Hash;
  /** The commit message waiting in `MERGE_MSG`. */
  message: string;
  /**
   * Paths still unmerged, with the conflict kind. The staging area keeps "our" version of each
   * (real Git keeps three stages); `git add` resolves a path and removes it from here.
   */
  conflicts: Record<string, ConflictKind>;
}

export interface RepoState {
  /** Files in the learner's working directory. */
  worktree: FileMap;
  /** `null` until `git init` runs. */
  git: GitRepo | null;
  /** Logical clock in seconds since the epoch; advances on each commit so hashes are deterministic. */
  clock: number;
  user: Person;
}

export type OutputKind = 'out' | 'err' | 'tip';

/** Languages HEADstart's own tips are written in. Git's output itself stays English. */
export type Locale = 'en' | 'ka';

/** A HEADstart tip in every supported language. */
export type Localized = Record<Locale, string>;

export interface ExecuteOptions {
  /** Language for tips; defaults to English. */
  locale?: Locale;
}

/** Terminal colours Git uses by default (`color.ui=auto`). */
export type OutputColor = 'green' | 'red' | 'yellow' | 'blue' | 'magenta' | 'cyan';

/** A piece of a line with its colour; `bold` matches Git's bold branch names. */
export interface OutputSpan {
  text: string;
  color?: OutputColor;
  bold?: boolean;
}

/** One printed line: plain text, or coloured pieces. */
export type StyledLine = string | OutputSpan[];

export interface OutputLine {
  /** `out` and `err` mirror real Git; `tip` is HEADstart's friendly explanation. */
  kind: OutputKind;
  /** The plain text, always equal to the spans joined together. */
  text: string;
  /** Colours, when the line has any. */
  spans?: OutputSpan[];
}

export type FileChange = 'added' | 'modified' | 'deleted';

/** What happened, in order, so the visualizer can animate it. */
export type EngineEvent =
  | { type: 'repo-initialized'; branch: string; reinitialized: boolean }
  | { type: 'file-written'; path: string; created: boolean }
  | { type: 'file-deleted'; path: string }
  | { type: 'file-staged'; path: string; change: FileChange }
  /** `git restore --staged`: the staging area went back to the last commit for this path. */
  | { type: 'file-unstaged'; path: string }
  /** `git restore`: a working-directory file went back to its staged or committed version. */
  | { type: 'file-restored'; path: string; created: boolean }
  /** `git rm`: Git stopped tracking the file; `cached` means the working copy stays. */
  | { type: 'file-removed'; path: string; cached: boolean }
  /** `git mv`: a tracked file moved to a new path, in the working directory and the staging area. */
  | { type: 'file-moved'; from: string; to: string }
  | {
      type: 'commit-created';
      hash: Hash;
      parents: Hash[];
      message: string;
      /** Paths that differ from the first parent. */
      changes: { path: string; change: FileChange }[];
      /** Set by `commit --amend`: the commit this one replaces. */
      replaces?: Hash;
      /** Set by cherry-pick and rebase: the commit this one copies. */
      copies?: Hash;
      /** Set by revert: the commit this one undoes. */
      reverts?: Hash;
    }
  | { type: 'ref-moved'; ref: string; from: Hash | null; to: Hash }
  | { type: 'branch-created'; name: string; hash: Hash }
  | { type: 'branch-deleted'; name: string; hash: Hash }
  /**
   * HEAD moved (`git switch`, `git checkout`). `from` and `to` are branch names, or short
   * hashes when HEAD is detached; `detached` is set when HEAD now points straight at a commit.
   */
  | { type: 'head-moved'; from: string; to: string; hash: Hash | null; detached?: boolean }
  | { type: 'history-shown'; hashes: Hash[] }
  /** `git merge` moved the branch forward without a merge commit. */
  | { type: 'merge-fast-forward'; branch: string | null; from: Hash; to: Hash; merged: string }
  /** `git merge` stopped with conflicts in these paths; the merge waits for `git commit`. */
  | { type: 'merge-conflict'; paths: string[]; merged: string; hash: Hash }
  /** `git add` marked a conflicted path as resolved. */
  | { type: 'conflict-resolved'; path: string }
  /** `git merge --abort` put HEAD, the staging area and the files back as they were. */
  | { type: 'merge-aborted'; hash: Hash }
  /** `git reset`: the branch (or detached HEAD) moved to `to`, in the given mode. */
  | {
      type: 'reset';
      mode: 'soft' | 'mixed' | 'hard';
      branch: string | null;
      from: Hash | null;
      to: Hash | null;
    }
  /** A cherry-pick, revert or rebase stopped on a conflict while replaying `hash`. */
  | {
      type: 'pick-conflict';
      operation: 'cherry-pick' | 'revert' | 'rebase';
      paths: string[];
      hash: Hash;
    }
  /** `--abort` of a cherry-pick, revert or rebase: back to `hash`. */
  | { type: 'operation-aborted'; operation: 'cherry-pick' | 'revert' | 'rebase'; hash: Hash }
  /** `git rebase` finished: `branch` (or a detached HEAD) moved from `from` to `to`. */
  | { type: 'rebase-finished'; branch: string | null; from: Hash; to: Hash; onto: Hash }
  /** `git stash` saved changes as `stash@{0}` and cleaned the working directory. */
  | { type: 'stash-saved'; message: string; paths: string[] }
  /** `git stash apply` or `pop` brought saved changes back; `conflicts` lists clashes. */
  | { type: 'stash-applied'; index: number; dropped: boolean; paths: string[]; conflicts: string[] }
  /** `git stash drop` or `clear` threw entries away. */
  | { type: 'stash-dropped'; index: number | null }
  /** `git diff` printed changes for these paths (none when nothing differs). */
  | { type: 'diff-shown'; paths: string[] }
  | { type: 'terminal-cleared' };

export interface ExecResult {
  state: RepoState;
  output: OutputLine[];
  events: EngineEvent[];
  /** 0 on success, like a real shell. */
  exitCode: number;
}
