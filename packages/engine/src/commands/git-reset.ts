import {
  diffTrees,
  headCommit,
  headFiles,
  matchesPathspec,
  normalizePath,
  type Run,
  resolveRevision,
  shortHash,
  worktreeTree,
} from '../core';
import { writeWork } from '../merge-trees';
import type { ExecResult, GitRepo, Hash, TreeMap } from '../types';
import { reachableCommits } from './git-log';

type Mode = 'soft' | 'mixed' | 'hard';

/** `M\tpath` lines for tracked files whose working copy differs from the staging area. */
function unstagedLines(run: Run, repo: GitRepo): string[] {
  const work = worktreeTree(run.state.worktree);
  return diffTrees(repo.index, work)
    .filter((c) => c.change !== 'added')
    .map((c) => `${c.change === 'deleted' ? 'D' : 'M'}\t${c.path}`);
}

function printUnstaged(run: Run, repo: GitRepo): void {
  const lines = unstagedLines(run, repo);
  if (lines.length === 0) return;
  run.out('Unstaged changes after reset:');
  for (const line of lines) run.out(line);
}

function ambiguous(run: Run, arg: string): ExecResult {
  return run
    .err(`fatal: ambiguous argument '${arg}': unknown revision or path not in the working tree.`)
    .err("Use '--' to separate paths from revisions, like this:")
    .err("'git <command> [<revision>...] -- [<file>...]'")
    .tip({
      en: `There is no commit, branch or file called ${arg}. See commits with git log --oneline.`,
      ka: `კომიტი, ბრანჩი ან ფაილი სახელით ${arg} არ არსებობს. კომიტები git log --oneline-ით ნახე.`,
    })
    .fail(128);
}

/** `git reset [<commit>] -- <paths>`: the staging area takes the paths from the commit. */
function resetPaths(
  run: Run,
  repo: GitRepo,
  target: TreeMap,
  specs: string[],
  quiet: boolean,
): ExecResult {
  const known = [...new Set([...Object.keys(repo.index), ...Object.keys(target)])];
  const conflicts = repo.merge?.conflicts ?? {};
  for (const spec of specs) {
    const path = normalizePath(spec);
    if (path === null) {
      return run.err(`fatal: ${spec}: '${spec}' is outside repository`).fail(128);
    }
    for (const match of known.filter((p) => matchesPathspec(p, path)).sort()) {
      if (conflicts[match] !== undefined) {
        delete conflicts[match];
        run.emit({ type: 'conflict-resolved', path: match });
      }
      const blob = target[match];
      if (repo.index[match] === blob) continue;
      if (blob === undefined) delete repo.index[match];
      else repo.index[match] = blob;
      run.emit({ type: 'file-unstaged', path: match });
    }
  }
  if (!quiet) printUnstaged(run, repo);
  return run.done();
}

/** Commits that were on the branch before the reset and are on no branch now. */
function leftBehind(repo: GitRepo, from: Hash | null, to: Hash | null): number {
  if (!from) return 0;
  const kept = new Set(
    reachableCommits(repo, [...Object.values(repo.branches), ...(to ? [to] : [])]).map(
      (c) => c.hash,
    ),
  );
  return reachableCommits(repo, [from]).filter((c) => !kept.has(c.hash)).length;
}

export function gitReset(run: Run, repo: GitRepo, args: string[]): ExecResult {
  let mode: Mode | null = null;
  let quiet = false;
  let separator = false;
  const before: string[] = [];
  const after: string[] = [];
  for (const arg of args) {
    if (separator) after.push(arg);
    else if (arg === '--') separator = true;
    else if (arg === '--soft' || arg === '--mixed' || arg === '--hard') {
      mode = arg.slice(2) as Mode;
    } else if (arg === '-q' || arg === '--quiet') quiet = true;
    else if (arg.startsWith('-')) {
      return run
        .err(`error: unknown option \`${arg.replace(/^-+/, '')}'`)
        .tip({
          en: 'HEADstart knows git reset with --soft, --mixed and --hard.',
          ka: 'HEADstart-მა git reset-ის --soft, --mixed და --hard ვარიანტები იცის.',
        })
        .fail(129);
    } else before.push(arg);
  }

  // The first name is a commit when it resolves to one; otherwise everything is a path.
  let revision: string | undefined;
  let target: Hash | null = headCommit(repo)?.hash ?? null;
  const paths = [...after];
  if (before.length > 0) {
    const first = before[0]!;
    const resolved = resolveRevision(repo, first);
    if (resolved) {
      revision = first;
      target = resolved;
      paths.unshift(...before.slice(1));
    } else {
      paths.unshift(...before);
    }
    // Without `--`, every path must name something Git or the working directory knows.
    if (!separator) {
      const known = [
        ...Object.keys(repo.index),
        ...Object.keys(headFiles(repo)),
        ...Object.keys(run.state.worktree),
      ];
      for (const arg of before.slice(revision ? 1 : 0)) {
        const path = normalizePath(arg);
        if (path === null || !known.some((p) => matchesPathspec(p, path))) {
          return ambiguous(run, arg);
        }
      }
    }
  }
  const targetFiles: TreeMap = target ? repo.commits[target]!.files : {};

  if (paths.length > 0) {
    if (mode === 'soft' || mode === 'hard') {
      return run
        .err(`fatal: Cannot do ${mode} reset with paths.`)
        .tip({
          en: `To take a file out of the staging area, use git reset ${paths[0]} (no --${mode}). To throw away its changes, use git restore ${paths[0]}.`,
          ka: `ფაილის მოსამზადებელი არიდან ამოსაღებად გამოიყენე git reset ${paths[0]} (--${mode}-ის გარეშე). მისი ცვლილებების გასაუქმებლად კი git restore ${paths[0]}.`,
        })
        .fail(128);
    }
    return resetPaths(run, repo, targetFiles, paths, quiet);
  }

  const chosen: Mode = mode ?? 'mixed';
  const operation = repo.merge ? (repo.merge.kind ?? 'merge') : null;
  if (chosen === 'soft' && operation === 'merge') {
    return run
      .err('fatal: Cannot do a soft reset in the middle of a merge.')
      .tip({
        en: 'Finish the merge with git commit, or undo it with git merge --abort.',
        ka: 'გაერთიანება git commit-ით დაასრულე ან git merge --abort-ით გააუქმე.',
      })
      .fail(128);
  }

  const from = headCommit(repo)?.hash ?? null;
  const oldIndex = repo.index;
  const oldHead = headFiles(repo);
  const dirtyBefore =
    diffTrees(oldHead, oldIndex).length > 0 ||
    diffTrees(oldIndex, worktreeTree(run.state.worktree)).some((c) => c.change !== 'added');

  if (chosen !== 'soft') {
    repo.index = { ...targetFiles };
    for (const path of [...new Set([...Object.keys(oldIndex), ...Object.keys(targetFiles)])]) {
      if (oldIndex[path] !== targetFiles[path] && chosen === 'mixed') {
        run.emit({ type: 'file-unstaged', path });
      }
    }
  }
  if (chosen === 'hard') {
    const paths = new Set([...Object.keys(oldIndex), ...Object.keys(oldHead)]);
    for (const path of Object.keys(targetFiles)) paths.add(path);
    for (const path of [...paths].sort()) {
      const blob = targetFiles[path];
      writeWork(run, path, blob === undefined ? undefined : repo.blobs[blob]);
    }
  }

  // Moving HEAD ends a waiting merge, cherry-pick or revert. A rebase goes on.
  if (operation !== null) delete repo.merge;
  if (repo.sequence && repo.sequence.kind !== 'rebase') delete repo.sequence;

  if (target && target !== from) {
    const ref = repo.head.kind === 'branch' ? `refs/heads/${repo.head.name}` : 'HEAD';
    if (repo.head.kind === 'branch') repo.branches[repo.head.name] = target;
    else repo.head = { kind: 'detached', hash: target };
    repo.reflog.push({ from, to: target, message: `reset: moving to ${revision ?? 'HEAD'}` });
    run.emit({ type: 'ref-moved', ref, from, to: target });
  }
  run.emit({
    type: 'reset',
    mode: chosen,
    branch: repo.head.kind === 'branch' ? repo.head.name : null,
    from,
    to: target,
  });

  if (!quiet) {
    if (chosen === 'hard' && target) {
      run.out(
        `HEAD is now at ${shortHash(target)} ${repo.commits[target]!.message.split('\n')[0]}`,
      );
    } else if (chosen === 'mixed') {
      printUnstaged(run, repo);
    }
  }

  const lost = leftBehind(repo, from, target);
  if (lost > 0 && from) {
    run.tip({
      en: `${lost} commit${lost === 1 ? ' is' : 's are'} no longer on any branch. They still exist: git reset --hard ${shortHash(from)} would bring them back, as long as you remember that hash.`,
      ka: `${lost} კომიტი არცერთ ბრანჩზე აღარ არის. ისინი მაინც არსებობს: git reset --hard ${shortHash(from)} მათ დააბრუნებს, თუ ეს ჰეში (hash) გემახსოვრება.`,
    });
  } else if (chosen === 'hard' && dirtyBefore) {
    run.tip({
      en: '--hard threw away your uncommitted changes. Git cannot bring them back, so use it with care.',
      ka: '--hard-მა დაუკომიტებელი ცვლილებები წაშალა. Git მათ ვეღარ დააბრუნებს, ამიტომ ფრთხილად გამოიყენე.',
    });
  } else if (chosen === 'soft' && target !== from) {
    run.tip({
      en: 'The branch moved back, and the changes of the undone commits wait in the staging area, ready to commit again.',
      ka: 'ბრანჩი უკან გადავიდა, გაუქმებული კომიტების ცვლილებები კი მოსამზადებელ არეში დაგელოდება, ხელახლა დასაკომიტებლად მზად.',
    });
  }
  return run.done();
}
