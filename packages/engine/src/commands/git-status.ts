import { headCommit, paint, type Run, shortHash } from '../core';
import { waitingOperation } from '../operation';
import { applyRenames, type Change } from '../renames';
import { getStatus, type RepoStatus } from '../status';
import type { ExecResult, GitRepo, OutputColor, StyledLine } from '../types';

const LABELS = {
  added: 'new file:   ',
  modified: 'modified:   ',
  deleted: 'deleted:    ',
  renamed: 'renamed:    ',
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

const UNMERGED_LABELS = {
  'both-modified': 'both modified:',
  'both-added': 'both added:',
  'deleted-by-us': 'deleted by us:',
  'deleted-by-them': 'deleted by them:',
} as const;

const UNMERGED_CODES = {
  'both-modified': 'UU',
  'both-added': 'AA',
  'deleted-by-us': 'DU',
  'deleted-by-them': 'UD',
} as const;

export function branchLine(repo: GitRepo): string {
  return repo.head.kind === 'branch'
    ? `On branch ${repo.head.name}`
    : `HEAD detached at ${shortHash(repo.head.hash)}`;
}

/** Git's todo line for a rebase step: `pick 1a2b3c4 # Add title`. */
const pickLine = (repo: GitRepo, hash: string) =>
  `   pick ${shortHash(hash)} # ${repo.commits[hash]!.message.split('\n')[0]}`;

/** The block `git status` prints while a rebase waits: the steps done and the steps to go. */
function rebaseLines(repo: GitRepo, resolved: boolean): string[] {
  const seq = repo.sequence!;
  const lines: string[] = [];
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const done = seq.done;
  lines.push(
    `Last ${done.length === 1 ? 'command' : 'commands'} done (${plural(done.length, 'command')} done):`,
  );
  for (const hash of done.slice(-2)) lines.push(pickLine(repo, hash));
  if (done.length > 2) lines.push('  (see more in file .git/rebase-merge/done)');
  if (seq.todo.length === 0) lines.push('No commands remaining.');
  else {
    lines.push(
      `Next ${seq.todo.length === 1 ? 'command' : 'commands'} to do (${plural(seq.todo.length, 'remaining command')}):`,
    );
    for (const hash of seq.todo.slice(0, 2)) lines.push(pickLine(repo, hash));
  }
  const onto = shortHash(seq.onto!);
  lines.push(
    seq.branch
      ? `You are currently rebasing branch '${seq.branch}' on '${onto}'.`
      : `You are currently rebasing on '${onto}'.`,
  );
  if (resolved) lines.push('  (all conflicts fixed: run "git rebase --continue")', '');
  else {
    lines.push(
      '  (fix conflicts and then run "git rebase --continue")',
      '  (use "git rebase --skip" to skip this patch)',
      '  (use "git rebase --abort" to check out the original branch)',
      '',
    );
  }
  return lines;
}

/** The header for a cherry-pick or revert that waits for the learner. */
function pickLines(repo: GitRepo, kind: 'cherry-pick' | 'revert', resolved: boolean): string[] {
  const verb = kind === 'cherry-pick' ? 'cherry-picking' : 'reverting';
  const lines: string[] = repo.merge
    ? [`You are currently ${verb} commit ${shortHash(repo.merge.head)}.`]
    : [`${kind === 'cherry-pick' ? 'Cherry-pick' : 'Revert'} currently in progress.`];
  lines.push(
    resolved
      ? `  (all conflicts fixed: run "git ${kind} --continue")`
      : `  (fix conflicts and run "git ${kind} --continue")`,
    `  (use "git ${kind} --skip" to skip this patch)`,
    `  (use "git ${kind} --abort" to cancel the ${kind} operation)`,
    '',
  );
  return lines;
}

/** The long `git status` text, also printed by `git commit` when there is nothing to commit. */
export function longStatus(repo: GitRepo, status: RepoStatus): StyledLine[] {
  const operation = waitingOperation(repo);
  const resolved = status.unmerged.length === 0;
  const lines: StyledLine[] =
    operation === 'rebase'
      ? [`interactive rebase in progress; onto ${shortHash(repo.sequence!.onto!)}`]
      : [branchLine(repo)];
  const unborn = headCommit(repo) === null;
  if (unborn) lines.push('', 'No commits yet', '');
  if (operation === 'merge') {
    if (!resolved) {
      lines.push(
        'You have unmerged paths.',
        '  (fix conflicts and run "git commit")',
        '  (use "git merge --abort" to abort the merge)',
        '',
      );
    } else {
      lines.push(
        'All conflicts fixed but you are still merging.',
        '  (use "git commit" to conclude merge)',
        '',
      );
    }
  } else if (operation === 'rebase') {
    lines.push(...rebaseLines(repo, resolved));
  } else if (operation === 'cherry-pick' || operation === 'revert') {
    lines.push(...pickLines(repo, operation, resolved));
  }
  // Git gives no unstage advice while a merge or a cherry-pick waits.
  const unstageAdvice = operation !== 'merge' && operation !== 'cherry-pick';

  // Each section ends with a blank line, exactly like Git's output.
  // Staged entries are green, everything not staged yet is red, like Git in a colour terminal.
  const section = (title: string, hints: string[], entries: string[], color: OutputColor) => {
    lines.push(
      title,
      ...hints.map((h) => `  (${h})`),
      ...entries.map((e) => [{ text: '\t' }, paint(e, color)]),
      '',
    );
  };
  const describe = (changes: Change[]) =>
    changes.map((c) =>
      c.change === 'renamed'
        ? `${LABELS.renamed}${c.from} -> ${c.path}`
        : `${LABELS[c.change]}${c.path}`,
    );

  if (status.staged.length > 0) {
    section(
      'Changes to be committed:',
      unstageAdvice
        ? [
            unborn
              ? 'use "git rm --cached <file>..." to unstage'
              : 'use "git restore --staged <file>..." to unstage',
          ]
        : [],
      describe(applyRenames(status.staged, status.renamed)),
      'green',
    );
  }
  if (status.unmerged.length > 0) {
    const onlyBoth = status.unmerged.every((u) => u.kind.startsWith('both-'));
    section(
      'Unmerged paths:',
      [
        ...(unstageAdvice ? ['use "git restore --staged <file>..." to unstage'] : []),
        onlyBoth
          ? 'use "git add <file>..." to mark resolution'
          : 'use "git add/rm <file>..." as appropriate to mark resolution',
      ],
      status.unmerged.map((u) => `${UNMERGED_LABELS[u.kind].padEnd(17)}${u.path}`),
      'red',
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
      'red',
    );
  }
  const untracked = collapseUntracked(status.untracked, repo);
  if (untracked.length > 0) {
    section(
      'Untracked files:',
      ['use "git add <file>..." to include in what will be committed'],
      untracked,
      'red',
    );
  }

  if (status.staged.length === 0) {
    // Unmerged paths count as unstaged changes here, as in Git.
    if (status.unstaged.length > 0 || status.unmerged.length > 0) {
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

export function shortStatus(repo: GitRepo, status: RepoStatus): StyledLine[] {
  const codes = new Map<string, [string, string]>();
  const letter = { added: 'A', modified: 'M', deleted: 'D' } as const;
  const shown = new Map<string, string>();
  for (const c of applyRenames(status.staged, status.renamed)) {
    if (c.change === 'renamed') {
      codes.set(c.path, ['R', ' ']);
      shown.set(c.path, `${c.from} -> ${c.path}`);
    } else codes.set(c.path, [letter[c.change], ' ']);
  }
  for (const c of status.unstaged) {
    const entry = codes.get(c.path) ?? [' ', ' '];
    entry[1] = letter[c.change];
    codes.set(c.path, entry);
  }
  for (const u of status.unmerged) codes.set(u.path, [UNMERGED_CODES[u.kind], '']);
  const lines: StyledLine[] = [...codes.keys()].sort().map((path) => {
    const [x, y] = codes.get(path)!;
    // Both letters of an unmerged entry are red.
    if (y === '') return [paint(x, 'red'), { text: ` ${path}` }];
    return [paint(x, 'green'), paint(y, 'red'), { text: ` ${shown.get(path) ?? path}` }];
  });
  for (const path of collapseUntracked(status.untracked, repo)) {
    lines.push([paint('??', 'red'), { text: ` ${path}` }]);
  }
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
  if (lines.length > 0) run.lines(lines);
  return run.done();
}
