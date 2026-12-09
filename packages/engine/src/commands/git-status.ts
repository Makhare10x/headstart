import { headCommit, type Run, shortHash, type TreeChange } from '../core';
import { getStatus, type RepoStatus } from '../status';
import type { ExecResult, GitRepo } from '../types';

const LABELS = {
  added: 'new file:   ',
  modified: 'modified:   ',
  deleted: 'deleted:    ',
} as const;

/**
 * Git shows an untracked folder as `src/` instead of listing every file in it,
 * as long as Git tracks nothing inside that folder.
 */
export function collapseUntracked(untracked: string[], repo: GitRepo): string[] {
  const tracked = Object.keys(repo.index);
  const shown = new Set<string>();
  for (const path of untracked) {
    const parts = path.split('/');
    let entry = path;
    for (let depth = 1; depth < parts.length; depth++) {
      const dir = parts.slice(0, depth).join('/');
      if (!tracked.some((t) => t.startsWith(`${dir}/`))) {
        entry = `${dir}/`;
        break;
      }
    }
    shown.add(entry);
  }
  return [...shown].sort();
}

export function branchLine(repo: GitRepo): string {
  return repo.head.kind === 'branch'
    ? `On branch ${repo.head.name}`
    : `HEAD detached at ${shortHash(repo.head.hash)}`;
}

/** The long `git status` text, also printed by `git commit` when there is nothing to commit. */
export function longStatus(repo: GitRepo, status: RepoStatus): string[] {
  const lines = [branchLine(repo)];
  const unborn = headCommit(repo) === null;
  if (unborn) lines.push('', 'No commits yet', '');

  // Each section ends with a blank line, exactly like Git's output.
  const section = (title: string, hints: string[], entries: string[]) => {
    lines.push(title, ...hints.map((h) => `  (${h})`), ...entries.map((e) => `\t${e}`), '');
  };
  const describe = (changes: TreeChange[]) => changes.map((c) => `${LABELS[c.change]}${c.path}`);

  if (status.staged.length > 0) {
    section(
      'Changes to be committed:',
      [
        unborn
          ? 'use "git rm --cached <file>..." to unstage'
          : 'use "git restore --staged <file>..." to unstage',
      ],
      describe(status.staged),
    );
  }
  if (status.unstaged.length > 0) {
    const hasDeleted = status.unstaged.some((c) => c.change === 'deleted');
    section(
      'Changes not staged for commit:',
      [
        `use "git ${hasDeleted ? 'add/rm' : 'add'} <file>..." to update what will be committed`,
        'use "git restore <file>..." to discard changes in working directory',
      ],
      describe(status.unstaged),
    );
  }
  const untracked = collapseUntracked(status.untracked, repo);
  if (untracked.length > 0) {
    section(
      'Untracked files:',
      ['use "git add <file>..." to include in what will be committed'],
      untracked,
    );
  }

  if (status.staged.length === 0) {
    if (status.unstaged.length > 0) {
      lines.push('no changes added to commit (use "git add" and/or "git commit -a")');
    } else if (untracked.length > 0) {
      lines.push('nothing added to commit but untracked files present (use "git add" to track)');
    } else if (unborn) {
      lines.push('nothing to commit (create/copy files and use "git add" to track)');
    } else {
      lines.push('nothing to commit, working tree clean');
    }
  } else if (lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines;
}

export function shortStatus(repo: GitRepo, status: RepoStatus): string[] {
  const codes = new Map<string, [string, string]>();
  const letter = { added: 'A', modified: 'M', deleted: 'D' } as const;
  for (const c of status.staged) codes.set(c.path, [letter[c.change], ' ']);
  for (const c of status.unstaged) {
    const entry = codes.get(c.path) ?? [' ', ' '];
    entry[1] = letter[c.change];
    codes.set(c.path, entry);
  }
  const lines = [...codes.keys()].sort().map((path) => `${codes.get(path)!.join('')} ${path}`);
  for (const path of collapseUntracked(status.untracked, repo)) lines.push(`?? ${path}`);
  return lines;
}

export function gitStatus(run: Run, repo: GitRepo, args: string[]): ExecResult {
  let short = false;
  for (const arg of args) {
    if (arg === '-s' || arg === '--short') short = true;
    else if (arg === '--long') short = false;
    else return run.err(`error: unknown option \`${arg.replace(/^-+/, '')}'`).fail(129);
  }
  const status = getStatus(run.state)!;
  const lines = short ? shortStatus(repo, status) : longStatus(repo, status);
  if (lines.length > 0) run.out(lines.join('\n'));
  return run.done();
}
