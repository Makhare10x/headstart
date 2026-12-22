import { matchesPathspec, normalizePath, PROJECT_DIR, type Run, resolveRevision } from '../core';
import { abortCommand } from '../operation';
import type { ExecResult, GitRepo, TreeMap } from '../types';

const USAGE = 'usage: git restore [<options>] [--source=<branch>] <file>...';

/**
 * `git restore`: copies files back from the staging area (by default) or a commit.
 * `--staged` resets the staging area to HEAD, `--worktree` (the default) resets the working
 * directory. Like real Git it works in no-overlay mode: a file the source lacks is removed.
 */
export function gitRestore(run: Run, repo: GitRepo, args: string[]): ExecResult {
  let staged = false;
  let worktree = false;
  let source: string | undefined;
  const specs: string[] = [];
  let pathsOnly = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (pathsOnly || arg === '.' || !arg.startsWith('-')) specs.push(arg);
    else if (arg === '--') pathsOnly = true;
    else if (arg === '--staged') staged = true;
    else if (arg === '--worktree') worktree = true;
    else if (arg === '-q' || arg === '--quiet') continue;
    else if (arg.startsWith('--source=')) source = arg.slice('--source='.length);
    else if (arg === '-s' || arg === '--source') {
      source = args[++i];
      if (source === undefined) {
        return run.err(`error: option \`${arg.replace(/^-+/, '')}' requires a value`).fail(129);
      }
    } else if (/^-[SWq]+$/.test(arg)) {
      if (arg.includes('S')) staged = true;
      if (arg.includes('W')) worktree = true;
    } else {
      return run
        .err(`error: unknown option \`${arg.replace(/^-+/, '')}'`)
        .err(USAGE)
        .fail(129);
    }
  }
  if (!staged) worktree = true;

  if (specs.length === 0) {
    return run
      .err('fatal: you must specify path(s) to restore')
      .tip({
        en: 'Name the file to restore, like git restore notes.txt, or use git restore . for every file.',
        ka: 'მიუთითე ფაილი, რომლის აღდგენაც გინდა, მაგალითად: git restore notes.txt. ყველა ფაილისთვის გამოიყენე git restore .',
      })
      .fail(128);
  }

  // Where the files come from: the staging area, unless --staged or --source says a commit.
  let from: TreeMap;
  if (source !== undefined || staged) {
    const name = source ?? 'HEAD';
    const hash = resolveRevision(repo, name);
    if (!hash) {
      run.err(`fatal: could not resolve '${name}'`);
      if (name === 'HEAD') {
        run.tip({
          en: 'There is no commit yet, so there is nothing to go back to. Make a first commit, or keep the file staged for now.',
          ka: 'კომიტი ჯერ არ არსებობს, ამიტომ დასაბრუნებელი არაფერია. გააკეთე პირველი კომიტი ან ფაილი ჯერ მომზადებული დატოვე.',
        });
      }
      return run.fail(128);
    }
    from = repo.commits[hash]!.files;
  } else {
    from = repo.index;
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

  // A pathspec must match a file in the source or the staging area, or nothing changes.
  const known = [
    ...new Set([
      ...Object.keys(from),
      ...Object.keys(repo.index),
      ...Object.keys(repo.merge?.conflicts ?? {}),
    ]),
  ].sort();
  const selected = new Set<string>();
  for (let i = 0; i < paths.length; i++) {
    const matches = known.filter((path) => matchesPathspec(path, paths[i]!));
    if (matches.length === 0) {
      run.err(`error: pathspec '${specs[i]}' did not match any file(s) known to git`);
      run.tip({
        en: 'git restore only works on files Git tracks. Check the name with git status.',
        ka: 'git restore მხოლოდ იმ ფაილებზე მუშაობს, რომლებსაც Git აკვირდება. სახელი git status-ით შეამოწმე.',
      });
      return run.fail(1);
    }
    for (const path of matches) selected.add(path);
  }

  const conflicts = repo.merge?.conflicts ?? {};
  if (worktree && source === undefined) {
    const unmerged = [...selected].filter((path) => conflicts[path] !== undefined);
    if (unmerged.length > 0) {
      for (const path of unmerged) run.err(`error: path '${path}' is unmerged`);
      const operation = repo.merge?.kind ?? 'merge';
      const abort = abortCommand(operation);
      run.tip(
        abort
          ? {
              en: `This file is in a conflict. Fix it by hand and git add it, or undo the whole ${operation === 'merge' ? 'merge' : operation} with ${abort}.`,
              ka: `ეს ფაილი კონფლიქტშია. ხელით გაასწორე და git add-ით მოამზადე ან ყველაფერი ${abort}-ით გააუქმე.`,
            }
          : {
              en: 'This file is in a conflict. Fix it by hand and git add it.',
              ka: 'ეს ფაილი კონფლიქტშია. ხელით გაასწორე და git add-ით მოამზადე.',
            },
      );
      return run.fail(1);
    }
  }

  for (const path of selected) {
    const blob = from[path];
    // Resetting a conflicted path in the staging area also settles the conflict.
    if (staged && conflicts[path] !== undefined) {
      delete conflicts[path];
      run.emit({ type: 'conflict-resolved', path });
    }
    if (staged && repo.index[path] !== blob) {
      if (blob === undefined) delete repo.index[path];
      else repo.index[path] = blob;
      run.emit({ type: 'file-unstaged', path });
    }
    if (!worktree) continue;
    const current = run.state.worktree[path];
    if (blob === undefined) {
      if (current !== undefined) {
        delete run.state.worktree[path];
        run.emit({ type: 'file-deleted', path });
      }
    } else if (current !== repo.blobs[blob]) {
      run.state.worktree[path] = repo.blobs[blob]!;
      run.emit({ type: 'file-restored', path, created: current === undefined });
    }
  }
  return run.done();
}
