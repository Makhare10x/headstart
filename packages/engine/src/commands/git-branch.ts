import { headCommit, PROJECT_DIR, paint, type Run, shortHash } from '../core';
import type { ExecResult, GitRepo } from '../types';
import { reachableCommits } from './git-log';

/** A simplified `git check-ref-format --branch`: the rules a beginner can actually break. */
export function isValidBranchName(name: string): boolean {
  if (name === '' || name === 'HEAD' || name.startsWith('-')) return false;
  if (name.startsWith('/') || name.endsWith('/') || name.endsWith('.')) return false;
  if (name.endsWith('.lock') || name.includes('..') || name.includes('//')) return false;
  if (name.includes('@{')) return false;
  // Spaces, control characters and ~ ^ : ? * [ \ are not allowed anywhere.
  // biome-ignore lint/suspicious/noControlCharactersInRegex: Git forbids control characters in ref names
  if (/[\s\u0000-\u001f\u007f~^:?*[\\]/.test(name)) return false;
  return name.split('/').every((part) => part !== '' && !part.startsWith('.'));
}

function list(run: Run, repo: GitRepo): ExecResult {
  const current = repo.head.kind === 'branch' ? repo.head.name : null;
  if (repo.head.kind === 'detached') {
    run.lines([[paint(`* (HEAD detached at ${shortHash(repo.head.hash)})`, 'green')]]);
  }
  for (const name of Object.keys(repo.branches).sort()) {
    if (name === current) run.lines([[paint(`* ${name}`, 'green')]]);
    else run.out(`  ${name}`);
  }
  if (Object.keys(repo.branches).length === 0) {
    run.tip({
      en: 'No branches yet. A branch appears once you make the first commit.',
      ka: 'ბრანჩები ჯერ არ არის. ბრანჩი პირველი კომიტის შემდეგ გაჩნდება.',
    });
  }
  return run.done();
}

function create(run: Run, repo: GitRepo, name: string, start: string | undefined): ExecResult {
  if (!isValidBranchName(name)) {
    return run
      .err(`fatal: '${name}' is not a valid branch name`)
      .tip({
        en: 'Use letters, numbers, - and /, like feature/login. Spaces are not allowed.',
        ka: 'გამოიყენე ასოები, ციფრები, - და /, მაგალითად: feature/login. სახელში ჰარი (space) არ უნდა იყოს.',
      })
      .fail(128);
  }
  if (repo.branches[name] !== undefined) {
    return run
      .err(`fatal: a branch named '${name}' already exists`)
      .tip({
        en: `Pick another name, or move to it with git switch ${name}.`,
        ka: `აირჩიე სხვა სახელი ან გადადი მასზე: git switch ${name}.`,
      })
      .fail(128);
  }
  let hash: string | undefined;
  if (start === undefined) {
    hash = headCommit(repo)?.hash;
    if (!hash) {
      const current = repo.head.kind === 'branch' ? repo.head.name : 'HEAD';
      return run
        .err(`fatal: not a valid object name: '${current}'`)
        .tip({
          en: 'A branch points at a commit, so make your first commit before creating branches.',
          ka: 'ბრანჩი კომიტზე მიუთითებს, ამიტომ ბრანჩების შექმნამდე პირველი კომიტი გააკეთე.',
        })
        .fail(128);
    }
  } else {
    hash = resolveCommit(repo, start);
    if (!hash) return run.err(`fatal: not a valid object name: '${start}'`).fail(128);
  }
  repo.branches[name] = hash;
  run.emit({ type: 'branch-created', name, hash });
  run.tip({
    en: `Branch ${name} points at ${shortHash(hash)}. You are still on your old branch.`,
    ka: `ბრანჩი ${name} მიუთითებს კომიტზე ${shortHash(hash)}. შენ ისევ ძველ ბრანჩზე ხარ.`,
  });
  return run.done();
}

function remove(run: Run, repo: GitRepo, names: string[], force: boolean): ExecResult {
  if (names.length === 0) return run.err('fatal: branch name required').fail(128);
  let failed = false;
  const head = headCommit(repo);
  for (const name of names) {
    const hash = repo.branches[name];
    if (hash === undefined) {
      run.err(`error: branch '${name}' not found`);
      failed = true;
      continue;
    }
    if (repo.head.kind === 'branch' && repo.head.name === name) {
      run.err(`error: cannot delete branch '${name}' used by worktree at '${PROJECT_DIR}'`);
      run.tip({
        en: 'You are standing on this branch. Switch to another branch first.',
        ka: 'ახლა ამ ბრანჩზე დგახარ. ჯერ სხვა ბრანჩზე გადადი.',
      });
      failed = true;
      continue;
    }
    const merged =
      head !== null && reachableCommits(repo, [head.hash]).some((c) => c.hash === hash);
    if (!force && !merged) {
      run.err(`error: the branch '${name}' is not fully merged`);
      run.err(`hint: If you are sure you want to delete it, run 'git branch -D ${name}'`);
      run.tip({
        en: 'Its commits are not part of your current branch, so deleting it could lose work.',
        ka: 'მისი კომიტები შენს მიმდინარე ბრანჩში არ არის, ამიტომ წაშლისას ნამუშევარი შეიძლება დაიკარგოს.',
      });
      failed = true;
      continue;
    }
    delete repo.branches[name];
    run.out(`Deleted branch ${name} (was ${shortHash(hash)}).`);
    run.emit({ type: 'branch-deleted', name, hash });
  }
  return run.done(failed ? 1 : 0);
}

/** Resolves a branch name or a (short) commit hash. */
export function resolveCommit(repo: GitRepo, ref: string): string | undefined {
  if (ref === 'HEAD') return headCommit(repo)?.hash;
  if (repo.branches[ref] !== undefined) return repo.branches[ref];
  if (/^[0-9a-f]{4,40}$/.test(ref)) {
    const matches = Object.keys(repo.commits).filter((h) => h.startsWith(ref));
    if (matches.length === 1) return matches[0];
  }
  return undefined;
}

export function gitBranch(run: Run, repo: GitRepo, args: string[]): ExecResult {
  let mode: 'create' | 'delete' | 'list' = 'create';
  let force = false;
  const rest: string[] = [];
  for (const arg of args) {
    if (arg === '-d' || arg === '--delete') mode = 'delete';
    else if (arg === '-D') {
      mode = 'delete';
      force = true;
    } else if (arg === '-f' || arg === '--force') force = true;
    else if (arg === '-l' || arg === '--list') mode = 'list';
    else if (arg.startsWith('-') && arg !== '-')
      return run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`).fail(129);
    else rest.push(arg);
  }
  if (mode === 'delete') return remove(run, repo, rest, force);
  if (mode === 'list' || rest.length === 0) return list(run, repo);
  if (rest.length > 2) return run.err('fatal: too many arguments for a create operation').fail(128);
  return create(run, repo, rest[0]!, rest[1]);
}
