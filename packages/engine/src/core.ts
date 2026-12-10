import { byteLength, sha1 } from './sha1';
import type {
  Commit,
  EngineEvent,
  ExecResult,
  FileChange,
  FileMap,
  GitRepo,
  Hash,
  Locale,
  Localized,
  OutputLine,
  OutputSpan,
  Person,
  RepoState,
  StyledLine,
  TreeMap,
} from './types';

export const DEFAULT_BRANCH = 'main';
export const PROJECT_DIR = '/home/learner/project';
/** 1 September 2026, 09:00 UTC: the first day of the college year. */
export const DEFAULT_CLOCK = Date.UTC(2026, 8, 1, 9, 0, 0) / 1000;
export const DEFAULT_USER: Person = { name: 'Learner', email: 'learner@headstart.dev' };

export interface CreateStateOptions {
  files?: FileMap;
  clock?: number;
  user?: Person;
}

/** A fresh working directory with no repository yet. */
export function createRepoState(options: CreateStateOptions = {}): RepoState {
  return {
    worktree: { ...(options.files ?? {}) },
    git: null,
    clock: options.clock ?? DEFAULT_CLOCK,
    user: options.user ?? DEFAULT_USER,
  };
}

export function emptyRepo(branch = DEFAULT_BRANCH): GitRepo {
  return {
    blobs: {},
    commits: {},
    branches: {},
    head: { kind: 'branch', name: branch },
    index: {},
    reflog: [],
  };
}

export const shortHash = (hash: Hash): string => hash.slice(0, 7);

/** Same id as `git hash-object` for this content. */
export function hashBlob(content: string): Hash {
  return sha1(`blob ${byteLength(content)}\0${content}`);
}

/** A simplified tree id: stable for equal snapshots. (Real Git hashes a binary tree format.) */
export function hashTree(files: TreeMap): Hash {
  const body = Object.keys(files)
    .sort()
    .map((path) => `100644 blob ${files[path]}\t${path}`)
    .join('\n');
  return sha1(`tree ${byteLength(body)}\0${body}`);
}

export function buildCommit(input: Omit<Commit, 'hash' | 'tree'>): Commit {
  const tree = hashTree(input.files);
  const who = `${input.author.name} <${input.author.email}>`;
  const lines = [`tree ${tree}`, ...input.parents.map((p) => `parent ${p}`)];
  lines.push(
    `author ${who} ${input.authoredAt} +0000`,
    `committer ${who} ${input.committedAt} +0000`,
    '',
    input.message,
  );
  const body = `${lines.join('\n')}\n`;
  return { ...input, tree, hash: sha1(`commit ${byteLength(body)}\0${body}`) };
}

/** The commit HEAD points at, or `null` on a branch with no commits yet. */
export function headCommit(repo: GitRepo): Commit | null {
  const hash = repo.head.kind === 'branch' ? repo.branches[repo.head.name] : repo.head.hash;
  return hash ? (repo.commits[hash] ?? null) : null;
}

/**
 * The commit a name points at: `HEAD` (or `@`), a branch, or a full or abbreviated hash
 * (4 or more characters, unique), followed by any number of `~n` (n first parents back) and
 * `^n` (the n-th parent) steps, like `HEAD~2` or `main^`. `null` when nothing matches.
 */
export function resolveRevision(repo: GitRepo, name: string): Hash | null {
  const match = /^([^~^]+)((?:[~^]\d*)*)$/.exec(name);
  if (!match) return null;
  const [, base, steps] = match as unknown as [string, string, string];
  let hash: Hash | null;
  if (base === 'HEAD' || base === '@') hash = headCommit(repo)?.hash ?? null;
  else if (repo.branches[base]) hash = repo.branches[base]!;
  else if (/^[0-9a-f]{4,40}$/.test(base)) {
    const matches = Object.keys(repo.commits).filter((h) => h.startsWith(base));
    hash = matches.length === 1 ? matches[0]! : null;
  } else hash = null;

  for (const [, op, digits] of steps.matchAll(/([~^])(\d*)/g)) {
    if (!hash) return null;
    const n = digits === '' ? 1 : Number(digits);
    if (op === '~') {
      for (let i = 0; i < n && hash; i++) hash = repo.commits[hash]!.parents[0] ?? null;
    } else if (n > 0) {
      hash = repo.commits[hash]!.parents[n - 1] ?? null;
    }
  }
  return hash;
}

export function headFiles(repo: GitRepo): TreeMap {
  return headCommit(repo)?.files ?? {};
}

export interface TreeChange {
  path: string;
  change: FileChange;
}

/** What changed going from `before` to `after`, sorted by path. */
export function diffTrees(before: TreeMap, after: TreeMap): TreeChange[] {
  const paths = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changes: TreeChange[] = [];
  for (const path of [...paths].sort()) {
    const a = before[path];
    const b = after[path];
    if (a === b) continue;
    changes.push({
      path,
      change: a === undefined ? 'added' : b === undefined ? 'deleted' : 'modified',
    });
  }
  return changes;
}

/** Hashes every working-directory file, without storing blobs. */
export function worktreeTree(worktree: FileMap): TreeMap {
  const tree: TreeMap = {};
  for (const [path, content] of Object.entries(worktree)) tree[path] = hashBlob(content);
  return tree;
}

/**
 * Normalises a path typed by the learner: `./a.txt` → `a.txt`, `src/` → `src`, `.` → ``.
 * Returns `null` for paths that leave the project, such as `../secret`.
 */
export function normalizePath(input: string): string | null {
  const parts: string[] = [];
  for (const part of input.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (parts.length === 0) return null;
      parts.pop();
    } else {
      parts.push(part);
    }
  }
  return parts.join('/');
}

/** True when `path` is the pathspec itself or sits inside it (`` matches everything). */
export function matchesPathspec(path: string, spec: string): boolean {
  return spec === '' || path === spec || path.startsWith(`${spec}/`);
}

/** Shorthand for a coloured span. */
export const paint = (text: string, color: OutputSpan['color'], bold = false): OutputSpan =>
  bold ? { text, color, bold } : { text, color };

/** Collects output and events for one command, then builds the result. */
export class Run {
  readonly output: OutputLine[] = [];
  readonly events: EngineEvent[] = [];

  constructor(
    public state: RepoState,
    readonly locale: Locale = 'en',
  ) {}

  out(text: string): this {
    for (const line of text.split('\n')) this.output.push({ kind: 'out', text: line });
    return this;
  }

  err(text: string): this {
    for (const line of text.split('\n')) this.output.push({ kind: 'err', text: line });
    return this;
  }

  /** Prints lines that may carry colours, like Git's coloured status and log. */
  lines(lines: StyledLine[]): this {
    for (const line of lines) {
      if (typeof line === 'string') {
        this.output.push({ kind: 'out', text: line });
        continue;
      }
      const text = line.map((s) => s.text).join('');
      // Lines without any colour stay plain text.
      if (line.every((s) => s.color === undefined && !s.bold))
        this.output.push({ kind: 'out', text });
      else this.output.push({ kind: 'out', text, spans: line });
    }
    return this;
  }

  /** HEADstart's own explanation, in the learner's language. */
  tip(text: Localized): this {
    this.output.push({ kind: 'tip', text: text[this.locale] });
    return this;
  }

  emit(event: EngineEvent): this {
    this.events.push(event);
    return this;
  }

  done(exitCode = 0): ExecResult {
    return { state: this.state, output: this.output, events: this.events, exitCode };
  }

  fail(exitCode = 1): ExecResult {
    return this.done(exitCode);
  }
}

/**
 * Deep copy, so commands can change state freely without touching the caller's copy.
 * The state is plain JSON data by design, which also makes it easy to save and replay.
 */
export function cloneState(state: RepoState): RepoState {
  return JSON.parse(JSON.stringify(state)) as RepoState;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Git's default date format, in UTC: `Tue Sep 1 09:00:00 2026 +0000`. */
export function formatGitDate(timestamp: number): string {
  const d = new Date(timestamp * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  return `${DAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()} ${time} ${d.getUTCFullYear()} +0000`;
}
