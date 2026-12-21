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
  /** Set while a merge has stopped to let the learner fix conflicts (Git's `MERGE_HEAD`). */
  merge?: MergeInProgress;
}

/** How a path ended up unmerged, as `git status` names it. */
export type ConflictKind = 'both-modified' | 'both-added' | 'deleted-by-us' | 'deleted-by-them';

/** A merge waiting for `git commit` or `git merge --abort`. */
export interface MergeInProgress {
  /** The commit being merged in (`MERGE_HEAD`). */
  head: Hash;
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
