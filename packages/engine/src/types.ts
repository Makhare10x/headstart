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

export interface OutputLine {
  /** `out` and `err` mirror real Git; `tip` is HEADstart's friendly explanation. */
  kind: OutputKind;
  text: string;
}

export type FileChange = 'added' | 'modified' | 'deleted';

/** What happened, in order, so the visualizer can animate it. */
export type EngineEvent =
  | { type: 'repo-initialized'; branch: string; reinitialized: boolean }
  | { type: 'file-written'; path: string; created: boolean }
  | { type: 'file-deleted'; path: string }
  | { type: 'file-staged'; path: string; change: FileChange }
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
  | { type: 'history-shown'; hashes: Hash[] }
  | { type: 'terminal-cleared' };

export interface ExecResult {
  state: RepoState;
  output: OutputLine[];
  events: EngineEvent[];
  /** 0 on success, like a real shell. */
  exitCode: number;
}
