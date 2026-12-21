import {
  hashBlob,
  headFiles,
  matchesPathspec,
  normalizePath,
  PROJECT_DIR,
  type Run,
} from '../core';
import type { ExecResult, GitRepo } from '../types';

const USAGE = `usage: git rm [-f | --force] [-n] [-r] [--cached] [--ignore-unmatch]
              [--quiet] [--pathspec-from-file=<file> [--pathspec-file-nul]]
              [--] [<pathspec>...]

    -n, --[no-]dry-run    dry run
    -q, --[no-]quiet      do not list removed files
    --[no-]cached         only remove from the index
    -f, --[no-]force      override the up-to-date check
    -r                    allow recursive removal
    --[no-]ignore-unmatch exit with a zero status even if nothing matched`;

/** Real Git's wording for one group of files `git rm` refuses to remove. */
function refuse(run: Run, paths: string[], one: string, many: string, hint: string): void {
  run.err(`error: the following ${paths.length === 1 ? one : many}`);
  for (const path of paths) run.err(`    ${path}`);
  run.err(hint);
}

/**
 * `git rm`: stops tracking files and deletes them from the working directory. `--cached`
 * keeps the working copy. Like real Git it refuses, unless `-f`, when removing a file would
 * lose changes that exist nowhere else.
 */
export function gitRm(run: Run, repo: GitRepo, args: string[]): ExecResult {
  let force = false;
  let dryRun = false;
  let quiet = false;
  let recursive = false;
  let cached = false;
  let ignoreUnmatch = false;
  const specs: string[] = [];
  let pathsOnly = false;
  for (const arg of args) {
    if (pathsOnly || arg === '-' || !arg.startsWith('-')) specs.push(arg);
    else if (arg === '--') pathsOnly = true;
    else if (arg === '--force') force = true;
    else if (arg === '--dry-run') dryRun = true;
    else if (arg === '--quiet') quiet = true;
    else if (arg === '--cached') cached = true;
    else if (arg === '--ignore-unmatch') ignoreUnmatch = true;
    else if (arg.startsWith('--')) {
      return run
        .err(`error: unknown option \`${arg.slice(2)}'`)
        .err(USAGE)
        .fail(129);
    } else {
      for (const flag of arg.slice(1)) {
        if (flag === 'f') force = true;
        else if (flag === 'n') dryRun = true;
        else if (flag === 'q') quiet = true;
        else if (flag === 'r') recursive = true;
        else return run.err(`error: unknown switch \`${flag}'`).err(USAGE).fail(129);
      }
    }
  }

  if (specs.length === 0) {
    return run
      .err('fatal: No pathspec was given. Which files should I remove?')
      .tip({
        en: 'Name the file to remove, like git rm notes.txt.',
        ka: 'მიუთითე ფაილი, რომლის წაშლაც გინდა, მაგალითად: git rm notes.txt.',
      })
      .fail(128);
  }

  const conflicts = repo.merge?.conflicts ?? {};
  const known = [...new Set([...Object.keys(repo.index), ...Object.keys(conflicts)])].sort();
  const selected = new Set<string>();
  for (const spec of specs) {
    const path = normalizePath(spec);
    if (path === null) {
      return run
        .err(`fatal: ${spec}: '${spec}' is outside repository at '${PROJECT_DIR}'`)
        .fail(128);
    }
    const matches = known.filter((p) => matchesPathspec(p, path));
    if (matches.length === 0) {
      if (ignoreUnmatch) continue;
      run.err(`fatal: pathspec '${spec}' did not match any files`);
      if (run.state.worktree[path] !== undefined) {
        run.tip({
          en: `Git does not track ${spec}, so git rm cannot remove it. Delete an untracked file with plain rm ${spec}.`,
          ka: `Git ${spec}-ს არ აკვირდება, ამიტომ git rm მას ვერ წაშლის. ფაილი, რომელსაც Git არ აკვირდება, ჩვეულებრივი rm ${spec}-ით წაშალე.`,
        });
      } else {
        run.tip({
          en: 'Check the name with git status. git rm only removes files Git tracks.',
          ka: 'სახელი git status-ით შეამოწმე. git rm მხოლოდ იმ ფაილებს შლის, რომლებსაც Git აკვირდება.',
        });
      }
      return run.fail(128);
    }
    if (!recursive && matches.some((p) => p !== path)) {
      return run
        .err(`fatal: not removing '${spec}' recursively without -r`)
        .tip({
          en: `${spec} is a folder. Use git rm -r ${spec} to remove it with everything inside.`,
          ka: `${spec} საქაღალდეა. მის შიგთავსთან ერთად წასაშლელად გამოიყენე git rm -r ${spec}.`,
        })
        .fail(128);
    }
    for (const p of matches) selected.add(p);
  }
  const paths = [...selected].sort();

  // The safety check: never lose work that exists only in the file or only in the staging area.
  if (!force) {
    const head = headFiles(repo);
    const both: string[] = [];
    const staged: string[] = [];
    const local: string[] = [];
    for (const path of paths) {
      const content = run.state.worktree[path];
      if (conflicts[path] !== undefined || content === undefined) continue;
      const indexed = repo.index[path];
      const stagedChange = head[path] !== indexed;
      const localChange = hashBlob(content) !== indexed;
      if (stagedChange && localChange) both.push(path);
      else if (!cached) {
        if (stagedChange) staged.push(path);
        if (localChange) local.push(path);
      }
    }
    if (both.length + staged.length + local.length > 0) {
      const keep = '(use --cached to keep the file, or -f to force removal)';
      if (both.length > 0) {
        refuse(
          run,
          both,
          'file has staged content different from both the\nfile and the HEAD:',
          'files have staged content different from both the\nfile and the HEAD:',
          '(use -f to force removal)',
        );
      }
      if (staged.length > 0) {
        refuse(
          run,
          staged,
          'file has changes staged in the index:',
          'files have changes staged in the index:',
          keep,
        );
      }
      if (local.length > 0) {
        refuse(
          run,
          local,
          'file has local modifications:',
          'files have local modifications:',
          keep,
        );
      }
      run.tip({
        en: 'Git stopped so you do not lose changes that are not in any commit. Use --cached to stop tracking the file but keep it, or -f to delete it anyway.',
        ka: 'Git გაჩერდა, რომ ცვლილებები არ დაკარგო, რომლებიც არც ერთ კომიტში არ არის. --cached ფაილს დაგიტოვებს და Git მას აღარ დააკვირდება, -f კი ფაილს მაინც წაშლის.',
      });
      return run.fail(1);
    }
  }

  for (const path of paths) {
    if (!quiet) run.out(`rm '${path}'`);
    if (dryRun) continue;
    if (conflicts[path] !== undefined) {
      delete conflicts[path];
      run.emit({ type: 'conflict-resolved', path });
    }
    delete repo.index[path];
    if (!cached) delete run.state.worktree[path];
    run.emit({ type: 'file-removed', path, cached });
  }
  if (cached && !dryRun && paths.some((p) => headFiles(repo)[p] !== undefined)) {
    run.tip({
      en: 'The file stays in your folder, but Git no longer tracks it. The next commit records it as deleted.',
      ka: 'ფაილი საქაღალდეში რჩება, მაგრამ Git მას აღარ აკვირდება. შემდეგი კომიტი მას წაშლილად ჩაწერს.',
    });
  }
  return run.done();
}
