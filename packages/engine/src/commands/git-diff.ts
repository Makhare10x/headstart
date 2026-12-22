import {
  diffTrees,
  hashBlob,
  headFiles,
  matchesPathspec,
  normalizePath,
  PROJECT_DIR,
  paint,
  type Run,
  resolveRevision,
  shortHash,
} from '../core';
import { buildHunks, diffLines, rawLines } from '../diff';
import { applyRenames, detectRenames } from '../renames';
import { getStatus } from '../status';
import type { ExecResult, GitRepo, Hash, StyledLine, TreeMap } from '../types';

const NO_HASH = '0000000';

/** One side of a comparison: path to blob hash, plus a way to read each blob. */
interface Side {
  tree: TreeMap;
  read: (hash: Hash) => string;
}

/** The lines `git diff` prints for one file, in Git's default colours. */
export function fileDiff(
  path: string,
  before: { hash: Hash; text: string } | null,
  after: { hash: Hash; text: string } | null,
  rename?: { from: string; score: number },
): StyledLine[] {
  const meta = (text: string): StyledLine => [{ text, bold: true }];
  const old = rename?.from ?? path;
  const lines: StyledLine[] = [meta(`diff --git a/${old} b/${path}`)];
  if (rename) {
    lines.push(
      meta(`similarity index ${rename.score}%`),
      meta(`rename from ${old}`),
      meta(`rename to ${path}`),
    );
    // An identical copy has no content lines to show.
    if (before?.hash === after?.hash) return lines;
  }
  if (!before) lines.push(meta('new file mode 100644'));
  if (!after) lines.push(meta('deleted file mode 100644'));
  const from = before ? shortHash(before.hash) : NO_HASH;
  const to = after ? shortHash(after.hash) : NO_HASH;
  lines.push(meta(`index ${from}..${to}${before && after ? ' 100644' : ''}`));

  const hunks = buildHunks(before?.text ?? '', after?.text ?? '');
  // An empty file that appears or disappears has no lines to show.
  if (hunks.length === 0) return lines;
  lines.push(meta(before ? `--- a/${old}` : '--- /dev/null'));
  lines.push(meta(after ? `+++ b/${path}` : '+++ /dev/null'));
  for (const hunk of hunks) {
    lines.push(
      hunk.context
        ? [paint(hunk.range, 'cyan'), { text: ` ${hunk.context}` }]
        : [paint(hunk.range, 'cyan')],
    );
    for (const op of hunk.ops) {
      const text = `${op.kind}${op.line.replace(/\n$/, '')}`;
      if (op.kind === '-') lines.push([paint(text, 'red')]);
      else if (op.kind === '+') lines.push([paint(text, 'green')]);
      else lines.push(text);
      if (!op.line.endsWith('\n')) lines.push('\\ No newline at end of file');
    }
  }
  return lines;
}

/**
 * `diff --cc` for a conflicted file: the working copy against "our" and "their" versions, one
 * column of `+`/`-` per side. HEADstart prints the whole file as one hunk; real Git trims
 * unchanged stretches of long files, which never happens in the small files of the levels.
 */
function combinedDiff(run: Run, repo: GitRepo, path: string): StyledLine[] {
  const merge = repo.merge!;
  const oursBlob = headFiles(repo)[path];
  const theirsBlob = (merge.theirs ?? repo.commits[merge.head]!.files)[path];
  const work = rawLines(run.state.worktree[path] ?? '');
  const parents = [oursBlob, theirsBlob].map((blob) =>
    rawLines(blob === undefined ? '' : repo.blobs[blob]!),
  );
  const meta = (text: string): StyledLine => [{ text, bold: true }];
  const lines: StyledLine[] = [
    meta(`diff --cc ${path}`),
    meta(
      `index ${[oursBlob, theirsBlob].map((b) => (b ? shortHash(b) : NO_HASH)).join(',')}..${NO_HASH}`,
    ),
    meta(`--- a/${path}`),
    meta(`+++ b/${path}`),
  ];
  const range = (n: number) => `${n === 0 ? 0 : 1},${n}`;
  lines.push([
    paint(
      `@@@ -${range(parents[0]!.length)} -${range(parents[1]!.length)} +${range(work.length)} @@@`,
      'cyan',
    ),
  ]);

  // For each parent: which working lines it lacks, and its removed lines before each working line.
  const added = parents.map(() => new Array<boolean>(work.length).fill(false));
  const removed = parents.map(() => Array.from({ length: work.length + 1 }, () => [] as string[]));
  parents.forEach((lines, p) => {
    let j = 0;
    for (const op of diffLines(lines, work)) {
      if (op.kind === '-') removed[p]![j]!.push(op.line);
      else {
        if (op.kind === '+') added[p]![j] = true;
        j++;
      }
    }
  });
  const show = (cols: string, line: string): StyledLine => {
    const text = `${cols}${line.replace(/\n$/, '')}`;
    if (cols.includes('-')) return [paint(text, 'red')];
    if (cols.includes('+')) return [paint(text, 'green')];
    return text;
  };
  for (let j = 0; j <= work.length; j++) {
    for (const line of removed[0]![j]!) lines.push(show('- ', line));
    for (const line of removed[1]![j]!) lines.push(show(' -', line));
    if (j === work.length) break;
    lines.push(show(`${added[0]![j] ? '+' : ' '}${added[1]![j] ? '+' : ' '}`, work[j]!));
  }
  return lines;
}

function commitSide(repo: GitRepo, hash: Hash | null): Side {
  return {
    tree: hash ? repo.commits[hash]!.files : {},
    read: (blob) => repo.blobs[blob]!,
  };
}

/** The working directory, limited to the paths Git tracks. */
function worktreeSide(run: Run, tracked: string[]): Side {
  const tree: TreeMap = {};
  const texts: Record<Hash, string> = {};
  for (const path of tracked) {
    const text = run.state.worktree[path];
    if (text === undefined) continue;
    const hash = hashBlob(text);
    tree[path] = hash;
    texts[hash] = text;
  }
  return { tree, read: (hash) => texts[hash]! };
}

function ambiguous(run: Run, arg: string): ExecResult {
  return run
    .err(`fatal: ambiguous argument '${arg}': unknown revision or path not in the working tree.`)
    .err("Use '--' to separate paths from revisions, like this:")
    .err("'git <command> [<revision>...] -- [<file>...]'")
    .tip({
      en: `There is no file, branch or commit called ${arg}. Check the name with ls or git log --oneline.`,
      ka: `ფაილი, ბრანჩი ან კომიტი სახელით ${arg} არ არსებობს. სახელი შეამოწმე ls-ით ან git log --oneline-ით.`,
    })
    .fail(128);
}

export function gitDiff(run: Run, repo: GitRepo, args: string[]): ExecResult {
  let staged = false;
  const revisions: Hash[] = [];
  const specs: string[] = [];
  let pathsOnly = false;
  for (const arg of args) {
    if (pathsOnly) specs.push(arg);
    else if (arg === '--') pathsOnly = true;
    else if (arg === '--staged' || arg === '--cached') staged = true;
    else if (arg.startsWith('-') && arg !== '-') {
      return run
        .err(`error: invalid option: ${arg}`)
        .tip({
          en: 'HEADstart supports git diff, git diff --staged, git diff HEAD and file names for now.',
          ka: 'ჯერჯერობით HEADstart-ში მუშაობს git diff, git diff --staged, git diff HEAD და ფაილის სახელები.',
        })
        .fail(129);
    } else {
      // Like Git: a name is a revision if one exists, otherwise it must be a file on disk.
      const path = normalizePath(arg);
      const isFile =
        path !== null &&
        Object.keys(run.state.worktree).some((file) => matchesPathspec(file, path));
      const hash = specs.length === 0 ? resolveRevision(repo, arg) : null;
      if (hash && !isFile) revisions.push(hash);
      else if (isFile) specs.push(arg);
      else return ambiguous(run, arg);
    }
  }
  if (revisions.length > 2 || (staged && revisions.length > 1)) {
    return run.err('usage: git diff [<options>] [<commit>] [--] [<path>...]').fail(129);
  }

  const paths: string[] = [];
  for (const spec of specs) {
    const path = normalizePath(spec);
    if (path === null) {
      return run
        .err(`fatal: ${spec}: '${spec}' is outside repository at '${PROJECT_DIR}'`)
        .fail(128);
    }
    paths.push(path);
  }

  const tracked = [...new Set([...Object.keys(repo.index), ...Object.keys(headFiles(repo))])];
  const indexSide: Side = { tree: repo.index, read: (hash) => repo.blobs[hash]! };
  let before: Side;
  let after: Side;
  if (revisions.length === 2) {
    before = commitSide(repo, revisions[0]!);
    after = commitSide(repo, revisions[1]!);
  } else if (staged) {
    before = commitSide(repo, revisions[0] ?? resolveRevision(repo, 'HEAD'));
    after = indexSide;
  } else if (revisions.length === 1) {
    const commit = commitSide(repo, revisions[0]!);
    before = commit;
    after = worktreeSide(run, [...new Set([...Object.keys(commit.tree), ...tracked])]);
  } else {
    before = indexSide;
    after = worktreeSide(run, Object.keys(repo.index));
  }

  const wanted = (path: string) =>
    paths.length === 0 || paths.some((p) => matchesPathspec(path, p));
  // Comparisons that involve the staging area show conflicted paths in their own way.
  const usesIndex = revisions.length === 0;
  const conflicts = usesIndex ? (repo.merge?.conflicts ?? {}) : {};
  const changes = diffTrees(before.tree, after.tree).filter(
    (c) => wanted(c.path) && conflicts[c.path] === undefined,
  );
  const unmerged = Object.keys(conflicts).filter(wanted);
  const renames = detectRenames(before.tree, after.tree, before.read, after.read).filter(
    (r) => wanted(r.from) && wanted(r.to) && conflicts[r.from] === undefined,
  );
  const entries = [
    ...applyRenames(changes, renames),
    ...unmerged.map((path) => ({ path, change: 'unmerged' as const })),
  ].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const shown: string[] = [];
  for (const entry of entries) {
    const path = entry.path;
    if (entry.change === 'unmerged') {
      shown.push(path);
      run.lines(staged ? [`* Unmerged path ${path}`] : combinedDiff(run, repo, path));
      continue;
    }
    const old = entry.change === 'renamed' ? entry.from : path;
    shown.push(...(old === path ? [path] : [old, path]));
    const a = before.tree[old];
    const b = after.tree[path];
    run.lines(
      fileDiff(
        path,
        a === undefined ? null : { hash: a, text: before.read(a) },
        b === undefined ? null : { hash: b, text: after.read(b) },
        entry.change === 'renamed' ? { from: entry.from, score: entry.score } : undefined,
      ),
    );
  }
  run.emit({ type: 'diff-shown', paths: shown });

  if (shown.length === 0 && paths.length === 0 && revisions.length === 0) {
    const status = getStatus(run.state)!;
    if (!staged && status.staged.length > 0) {
      run.tip({
        en: 'No unstaged changes. Your staged changes show with git diff --staged.',
        ka: 'მოუმზადებელი ცვლილებები არ არის. მომზადებულ ცვლილებებს git diff --staged გაჩვენებს.',
      });
    } else if (staged && status.unstaged.length > 0) {
      run.tip({
        en: 'Nothing is staged yet. Changes you have not staged show with git diff.',
        ka: 'ჯერ არაფერია მომზადებული. მოუმზადებელ ცვლილებებს git diff გაჩვენებს.',
      });
    } else if (status.untracked.length > 0) {
      run.tip({
        en: 'git diff only compares files Git already tracks. Stage a new file with git add, then see it with git diff --staged.',
        ka: 'git diff მხოლოდ იმ ფაილებს ადარებს, რომლებსაც Git უკვე აკვირდება. ახალი ფაილი git add-ით მოამზადე და git diff --staged-ით ნახე.',
      });
    }
  }
  return run.done();
}
