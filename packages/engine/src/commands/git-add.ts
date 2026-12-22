import {
  hashBlob,
  headFiles,
  matchesPathspec,
  normalizePath,
  PROJECT_DIR,
  type Run,
} from '../core';
import { hasConflictMarkers } from '../merge3';
import { resolvedTip } from '../operation';
import type { ExecResult, GitRepo } from '../types';

/** Stages the given paths; shared by `git add` and `git commit -a`. Returns the number of files staged. */
export function stagePaths(run: Run, repo: GitRepo, paths: string[]): number {
  let count = 0;
  for (const path of paths) {
    const content = run.state.worktree[path];
    const indexed = repo.index[path];
    if (repo.merge?.conflicts[path] !== undefined) {
      // Staging a conflicted file marks it as resolved, whatever its content.
      delete repo.merge.conflicts[path];
      const head = headFiles(repo)[path];
      if (content === undefined) delete repo.index[path];
      else {
        const blob = hashBlob(content);
        repo.blobs[blob] = content;
        repo.index[path] = blob;
      }
      run.emit({ type: 'conflict-resolved', path });
      const now = repo.index[path];
      if (now !== head) {
        const change = head === undefined ? 'added' : now === undefined ? 'deleted' : 'modified';
        run.emit({ type: 'file-staged', path, change });
      }
      count++;
      continue;
    }
    if (content === undefined) {
      if (indexed === undefined) continue;
      delete repo.index[path];
      run.emit({ type: 'file-staged', path, change: 'deleted' });
      count++;
      continue;
    }
    const blob = hashBlob(content);
    if (blob === indexed) continue;
    repo.blobs[blob] = content;
    repo.index[path] = blob;
    run.emit({ type: 'file-staged', path, change: indexed === undefined ? 'added' : 'modified' });
    count++;
  }
  return count;
}

export function gitAdd(run: Run, repo: GitRepo, args: string[]): ExecResult {
  const specs: string[] = [];
  let all = false;
  for (const arg of args) {
    if (arg === '-A' || arg === '--all') all = true;
    else if (arg === '--') continue;
    else if (arg.startsWith('-') && arg !== '-') {
      return run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`).fail(129);
    } else specs.push(arg);
  }

  if (specs.length === 0 && !all) {
    run.out('Nothing specified, nothing added.');
    run.out("hint: Maybe you wanted to say 'git add .'?");
    run.tip({
      en: 'Name the file to stage, like git add notes.txt, or use git add . to stage everything.',
      ka: 'მიუთითე ფაილი, რომლის მომზადებაც გინდა, მაგალითად: git add notes.txt. ყველაფრის მოსამზადებლად გამოიყენე git add .',
    });
    return run.done();
  }

  const normalized: string[] = [];
  for (const spec of specs) {
    const path = normalizePath(spec);
    if (path === null) {
      return run
        .err(`fatal: ${spec}: '${spec}' is outside repository at '${PROJECT_DIR}'`)
        .fail(128);
    }
    normalized.push(path);
  }
  if (all && normalized.length === 0) normalized.push('');

  const known = [
    ...new Set([
      ...Object.keys(run.state.worktree),
      ...Object.keys(repo.index),
      ...Object.keys(repo.merge?.conflicts ?? {}),
    ]),
  ].sort();
  const selected = new Set<string>();
  for (let i = 0; i < normalized.length; i++) {
    const spec = normalized[i]!;
    const matches = known.filter((path) => matchesPathspec(path, spec));
    if (matches.length === 0) {
      run.err(`fatal: pathspec '${specs[i] ?? spec}' did not match any files`);
      run.tip({
        en: 'Check the file name with ls. Git can only stage files that exist or that it already tracks.',
        ka: 'შეამოწმე ფაილის სახელი ls-ით. Git-ს მხოლოდ იმ ფაილების მომზადება შეუძლია, რომლებიც არსებობს ან რომლებსაც უკვე აკვირდება.',
      });
      return run.fail(128);
    }
    for (const path of matches) selected.add(path);
  }

  const wasConflicted = [...selected].filter((p) => repo.merge?.conflicts[p] !== undefined);
  stagePaths(run, repo, [...selected].sort());
  const marked = wasConflicted.filter((p) => hasConflictMarkers(run.state.worktree[p] ?? ''));
  if (marked.length > 0) {
    run.tip({
      en: `${marked[0]} still has conflict markers (<<<<<<<, =======, >>>>>>>). Git staged it anyway. Fix the file and git add it again before you commit.`,
      ka: `${marked[0]}-ში კონფლიქტის ნიშნები (<<<<<<<, =======, >>>>>>>) ისევ დარჩა. Git-მა ფაილი მაინც მოამზადა. დაკომიტებამდე ფაილი გაასწორე და ისევ git add გაუშვი.`,
    });
  } else if (wasConflicted.length > 0 && Object.keys(repo.merge?.conflicts ?? {}).length === 0) {
    const operation = repo.merge?.kind ?? 'merge';
    // A stash pop has nothing to finish: once its conflicts are resolved, it is over.
    if (operation === 'stash') delete repo.merge;
    run.tip(resolvedTip(operation));
  }
  return run.done();
}
