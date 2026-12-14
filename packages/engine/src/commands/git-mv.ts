import { normalizePath, PROJECT_DIR, type Run } from '../core';
import type { ExecResult, FileMap, GitRepo, Localized } from '../types';

const USAGE = `usage: git mv [-v] [-f] [-n] [-k] <source> <destination>
   or: git mv [-v] [-f] [-n] [-k] <source>... <destination-directory>

    -v, --[no-]verbose    be verbose
    -n, --[no-]dry-run    dry run
    -f, --[no-]force      force move/rename even if target exists
    -k                    skip move/rename errors`;

const isDir = (files: FileMap, path: string) =>
  path === '' || Object.keys(files).some((f) => f.startsWith(`${path}/`));
const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1);
const parentDir = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf('/')));
const under = (path: string, dir: string) => path === dir || path.startsWith(`${dir}/`);

/** Why one source cannot move, with a tip for the learner. */
interface MoveError {
  message: string;
  tip?: Localized;
}

/**
 * `git mv`: renames or moves tracked files and folders, in the working directory and the
 * staging area at once, so `git status` shows a rename. A folder moves with everything in it.
 */
export function gitMv(run: Run, repo: GitRepo, args: string[]): ExecResult {
  let force = false;
  let dryRun = false;
  let verbose = false;
  let skipErrors = false;
  const specs: string[] = [];
  let pathsOnly = false;
  for (const arg of args) {
    if (pathsOnly || arg === '-' || !arg.startsWith('-')) specs.push(arg);
    else if (arg === '--') pathsOnly = true;
    else if (arg === '--force') force = true;
    else if (arg === '--dry-run') dryRun = true;
    else if (arg === '--verbose') verbose = true;
    else if (arg.startsWith('--')) {
      return run
        .err(`error: unknown option \`${arg.slice(2)}'`)
        .err(USAGE)
        .fail(129);
    } else {
      for (const flag of arg.slice(1)) {
        if (flag === 'f') force = true;
        else if (flag === 'n') dryRun = true;
        else if (flag === 'v') verbose = true;
        else if (flag === 'k') skipErrors = true;
        else return run.err(`error: unknown switch \`${flag}'`).err(USAGE).fail(129);
      }
    }
  }

  if (specs.length < 2) {
    return run
      .err(USAGE)
      .tip({
        en: 'Name the file and its new name, like git mv notes.txt ideas.txt.',
        ka: 'მიუთითე ფაილი და მისი ახალი სახელი, მაგალითად: git mv notes.txt ideas.txt.',
      })
      .fail(129);
  }

  const paths: string[] = [];
  for (const spec of specs) {
    const path = normalizePath(spec);
    if (path === null) {
      return run.err(`fatal: '${spec}' is outside repository at '${PROJECT_DIR}'`).fail(128);
    }
    paths.push(path);
  }
  const destSpec = specs[specs.length - 1]!;
  const dest = paths.pop()!;
  const worktree = run.state.worktree;
  const conflicts = repo.merge?.conflicts ?? {};

  const intoDir = isDir(worktree, dest) && worktree[dest] === undefined;
  if (paths.length > 1 && !intoDir) {
    return run.err(`fatal: destination '${destSpec}' is not a directory`).fail(128);
  }
  if (!intoDir && destSpec.endsWith('/')) {
    return run
      .err(
        `fatal: destination directory does not exist, source=${paths[0]}, destination=${destSpec}`,
      )
      .fail(128);
  }

  const moves: { source: string; target: string; files: [string, string][] }[] = [];
  const targets = new Set<string>();
  for (const source of paths) {
    const target = intoDir
      ? dest === ''
        ? baseName(source)
        : `${dest}/${baseName(source)}`
      : dest;
    const check = (): MoveError | [string, string][] => {
      if (source === '' || (worktree[source] === undefined && !isDir(worktree, source))) {
        return {
          message: 'bad source',
          tip: {
            en: `There is no file or folder called ${source || '.'}. Check the name with ls.`,
            ka: `ფაილი ან საქაღალდე სახელით ${source || '.'} არ არსებობს. სახელი ls-ით შეამოწმე.`,
          },
        };
      }
      if (under(target, source)) return { message: 'can not move directory into itself' };
      let files: [string, string][];
      if (worktree[source] !== undefined) {
        if (conflicts[source] !== undefined) {
          return {
            message: 'conflicted',
            tip: {
              en: 'This file is in a merge conflict. Finish or abort the merge before you move it.',
              ka: 'ეს ფაილი გაერთიანების კონფლიქტშია. სანამ გადაიტან, გაერთიანება დაასრულე ან გააუქმე.',
            },
          };
        }
        if (repo.index[source] === undefined) {
          return {
            message: 'not under version control',
            tip: {
              en: `Git does not track ${source} yet, so it cannot move it. Stage it with git add ${source} first.`,
              ka: `Git ${source}-ს ჯერ არ აკვირდება, ამიტომ მას ვერ გადაიტანს. ჯერ git add ${source}-ით მოამზადე.`,
            },
          };
        }
        files = [[source, target]];
      } else {
        const inside = [...new Set([...Object.keys(worktree), ...Object.keys(repo.index)])]
          .filter((p) => under(p, source))
          .sort();
        if (!inside.some((p) => repo.index[p] !== undefined)) {
          return { message: 'source directory is empty' };
        }
        files = inside.map((p) => [p, target + p.slice(source.length)]);
      }
      const exists = worktree[target] !== undefined || isDir(worktree, target);
      if (exists && (!force || files.length > 1 || isDir(worktree, target))) {
        return {
          message: 'destination exists',
          tip: {
            en: `There is already a file called ${target}. Pick another name, or use -f to replace it.`,
            ka: `ფაილი სახელით ${target} უკვე არსებობს. აირჩიე სხვა სახელი ან ჩასანაცვლებლად გამოიყენე -f.`,
          },
        };
      }
      if (targets.has(target)) return { message: 'multiple sources for the same target' };
      return files;
    };

    const result = check();
    if (!Array.isArray(result)) {
      if (skipErrors) continue;
      run.err(`fatal: ${result.message}, source=${source}, destination=${target}`);
      if (result.tip) run.tip(result.tip);
      return run.fail(128);
    }
    const parent = parentDir(target);
    if (parent !== '' && !isDir(worktree, parent)) {
      if (skipErrors) continue;
      return run
        .err(`fatal: renaming '${source}' failed: No such file or directory`)
        .tip({
          en: `There is no folder called ${parent}. Git moves files only into folders that already exist.`,
          ka: `საქაღალდე სახელით ${parent} არ არსებობს. Git ფაილებს მხოლოდ არსებულ საქაღალდეებში გადაიტანს.`,
        })
        .fail(128);
    }
    targets.add(target);
    moves.push({ source, target, files: result });
  }

  for (const { source, target, files } of moves) {
    if (dryRun) run.out(`Checking rename of '${source}' to '${target}'`);
    if (dryRun || verbose) run.out(`Renaming ${source} to ${target}`);
    if (dryRun) continue;
    for (const [from, to] of files) {
      const blob = repo.index[from];
      delete repo.index[from];
      if (blob !== undefined) repo.index[to] = blob;
      const content = worktree[from];
      delete worktree[from];
      if (content !== undefined) worktree[to] = content;
      run.emit({ type: 'file-moved', from, to });
    }
  }
  return run.done();
}
