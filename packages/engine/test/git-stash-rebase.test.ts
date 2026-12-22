import { describe, expect, it } from 'vitest';
import { createRepoState, execute, getStatus, headCommit } from '../src/index';
import { gitText, runAll } from './helpers';

const committed = () =>
  runAll(
    ['git init', 'git add .', 'git commit -m "first commit"'],
    createRepoState({ files: { 'a.txt': 'a\n', 'b.txt': 'b\n' } }),
  ).state;

describe('git stash', () => {
  it('says when there is nothing to save', () => {
    const r = execute(committed(), 'git stash');
    expect(r.exitCode).toBe(0);
    expect(gitText(r)).toBe('No local changes to save');
    expect(r.state.git!.stash).toBeUndefined();
  });

  it('saves staged and unstaged changes and cleans the working directory', () => {
    const start = runAll(
      ['echo a2 >> a.txt', 'echo b2 >> b.txt', 'git add b.txt', 'echo n > new.txt'],
      committed(),
    ).state;
    const r = execute(start, 'git stash');
    expect(gitText(r)).toMatch(
      /^Saved working directory and index state WIP on main: [0-9a-f]{7} first commit$/,
    );
    expect(r.state.worktree).toEqual({ 'a.txt': 'a\n', 'b.txt': 'b\n', 'new.txt': 'n\n' });
    expect(getStatus(r.state)!.untracked).toEqual(['new.txt']);
    expect(gitText(execute(r.state, 'git stash list'))).toMatch(
      /^stash@\{0\}: WIP on main: [0-9a-f]{7} first commit$/,
    );
    expect(gitText(execute(r.state, 'git stash show'))).toBe(
      ' a.txt | 1 +\n b.txt | 1 +\n 2 files changed, 2 insertions(+)',
    );
    expect(r.events).toContainEqual(
      expect.objectContaining({ type: 'stash-saved', paths: ['a.txt', 'b.txt'] }),
    );
  });

  it('pop brings the changes back unstaged and drops the entry', () => {
    const saved = runAll(['echo a2 >> a.txt', 'git stash'], committed()).state;
    const r = execute(saved, 'git stash pop');
    expect(r.exitCode).toBe(0);
    expect(r.state.worktree['a.txt']).toBe('a\na2\n');
    expect(gitText(r)).toMatch(/Dropped refs\/stash@\{0\} \([0-9a-f]{40}\)$/);
    expect(r.state.git!.stash).toBeUndefined();
    expect(getStatus(r.state)!.unstaged).toEqual([{ path: 'a.txt', change: 'modified' }]);
  });

  it('apply keeps the entry; --index restores staged changes', () => {
    const saved = runAll(['echo a2 >> a.txt', 'git add a.txt', 'git stash'], committed()).state;
    const r = execute(saved, 'git stash apply --index');
    expect(r.state.git!.stash).toHaveLength(1);
    expect(getStatus(r.state)!.staged).toEqual([{ path: 'a.txt', change: 'modified' }]);
  });

  it('brings new files back staged and deleted files back unstaged', () => {
    const saved = runAll(
      ['echo n > n.txt', 'git add n.txt', 'git rm -q b.txt', 'git stash'],
      committed(),
    ).state;
    expect(saved.worktree['b.txt']).toBe('b\n');
    const r = execute(saved, 'git stash pop');
    const status = getStatus(r.state)!;
    expect(status.staged).toEqual([{ path: 'n.txt', change: 'added' }]);
    expect(status.unstaged).toEqual([{ path: 'b.txt', change: 'deleted' }]);
  });

  it('-u saves untracked files too', () => {
    const start = runAll(['echo n > new.txt'], committed()).state;
    expect(gitText(execute(start, 'git stash'))).toBe('No local changes to save');
    const r = execute(start, 'git stash push -u -m "with new"');
    expect(gitText(r)).toBe('Saved working directory and index state On main: with new');
    expect(r.state.worktree['new.txt']).toBeUndefined();
    const back = execute(r.state, 'git stash pop');
    expect(back.state.worktree['new.txt']).toBe('n\n');
    expect(gitText(back).split('\n')[0]).toBe('Already up to date.');
  });

  it('keeps the entry when local changes are in the way', () => {
    const saved = runAll(['echo zz >> a.txt', 'git stash', 'echo yy >> a.txt'], committed()).state;
    const r = execute(saved, 'git stash pop');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toContain('would be overwritten by merge:\n\ta.txt');
    expect(gitText(r).split('\n').at(-1)).toBe(
      'The stash entry is kept in case you need it again.',
    );
    expect(r.state.git!.stash).toHaveLength(1);
    expect(r.state.worktree['a.txt']).toBe('a\nyy\n');
  });

  it('stops on a conflict with Git’s labels and keeps the entry', () => {
    const saved = runAll(
      ['echo w >> a.txt', 'git stash', 'echo v >> a.txt', 'git commit -am v'],
      committed(),
    ).state;
    const r = execute(saved, 'git stash pop');
    expect(r.exitCode).toBe(1);
    expect(r.state.worktree['a.txt']).toBe(
      'a\n<<<<<<< Updated upstream\nv\n=======\nw\n>>>>>>> Stashed changes\n',
    );
    expect(r.state.git!.stash).toHaveLength(1);
    expect(getStatus(r.state)!.unmerged).toEqual([{ path: 'a.txt', kind: 'both-modified' }]);
    const fixed = runAll(['echo fixed > a.txt', 'git add a.txt', 'git stash drop'], r.state);
    expect(fixed.state.git!.merge).toBeUndefined();
    expect(fixed.state.git!.stash).toBeUndefined();
  });

  it('drop, clear and bad references', () => {
    const two = runAll(
      ['echo 1 >> a.txt', 'git stash', 'echo 2 >> b.txt', 'git stash'],
      committed(),
    ).state;
    expect(gitText(execute(two, 'git stash drop stash@{5}'))).toBe(
      'error: stash@{5} is not a valid reference',
    );
    const dropped = execute(two, 'git stash drop stash@{1}');
    expect(gitText(dropped)).toMatch(/^Dropped stash@\{1\} \([0-9a-f]{40}\)$/);
    expect(dropped.state.git!.stash).toHaveLength(1);
    expect(execute(two, 'git stash clear').state.git!.stash).toBeUndefined();
    expect(gitText(execute(committed(), 'git stash pop'))).toBe('No stash entries found.');
    expect(execute(committed(), 'git stash foo').exitCode).toBe(128);
  });
});

/** feature: "feature one" (a.txt line), "feature two" (f2.txt); main: "main work". On feature. */
const forked = (clash: boolean) =>
  runAll(
    [
      'git init',
      'git add .',
      'git commit -m one',
      'git switch -c feature',
      'echo feat >> a.txt',
      'git commit -am "feature one"',
      'echo f2 > f2.txt',
      'git add f2.txt',
      'git commit -m "feature two"',
      'git switch main',
      clash ? 'echo main >> a.txt' : 'echo m > m.txt',
      clash ? 'git commit -am "main work"' : 'git add m.txt',
      ...(clash ? [] : ['git commit -m "main work"']),
      'git switch feature',
    ],
    createRepoState({ files: { 'a.txt': 'title\n\nline1\n' } }),
  ).state;

const subjects = (state: ReturnType<typeof forked>, branch: string) => {
  const repo = state.git!;
  const out: string[] = [];
  let hash: string | undefined = repo.branches[branch];
  while (hash) {
    out.push(repo.commits[hash]!.message);
    hash = repo.commits[hash]!.parents[0];
  }
  return out;
};

describe('git rebase', () => {
  it('replays the branch on top of main as new commits', () => {
    const start = forked(false);
    const r = execute(start, 'git rebase main');
    expect(r.exitCode).toBe(0);
    expect(gitText(r)).toBe('Successfully rebased and updated refs/heads/feature.');
    expect(subjects(r.state, 'feature')).toEqual([
      'feature two',
      'feature one',
      'main work',
      'one',
    ]);
    expect(r.state.git!.head).toEqual({ kind: 'branch', name: 'feature' });
    expect(r.state.git!.sequence).toBeUndefined();
    expect(r.state.worktree['m.txt']).toBe('m\n');
    const copies = r.events.filter((e) => e.type === 'commit-created');
    expect(copies).toHaveLength(2);
    expect(r.events.at(-1)).toMatchObject({ type: 'rebase-finished', branch: 'feature' });
    // The original commits keep their author date.
    const head = headCommit(r.state.git!)!;
    expect(head.authoredAt).toBe(start.git!.commits[start.git!.branches.feature!]!.authoredAt);
  });

  it('is up to date when the branch already starts at main', () => {
    const done = runAll(['git rebase main'], forked(false)).state;
    expect(gitText(execute(done, 'git rebase main'))).toBe('Current branch feature is up to date.');
  });

  it('fast-forwards a branch that is behind', () => {
    const r = runAll(['git switch main', 'git rebase feature'], forked(false));
    expect(r.state.git!.head).toEqual({ kind: 'branch', name: 'main' });
    expect(subjects(r.state, 'main')[0]).toBe('main work');
    const behind = runAll(
      ['git switch --detach HEAD~1', 'git switch -c late', 'git rebase main'],
      runAll(['git switch main'], forked(false)).state,
    );
    expect(behind.state.git!.branches.late).toBe(behind.state.git!.branches.main);
  });

  it('switches to the named branch first', () => {
    const r = runAll(['git switch main', 'git rebase main feature'], forked(false));
    expect(r.state.git!.head).toEqual({ kind: 'branch', name: 'feature' });
    expect(subjects(r.state, 'feature')[2]).toBe('main work');
  });

  it('refuses to start with uncommitted changes', () => {
    const staged = runAll(['echo s > s.txt', 'git add s.txt'], forked(false)).state;
    expect(gitText(execute(staged, 'git rebase main'))).toBe(
      'error: cannot rebase: Your index contains uncommitted changes.\nerror: Please commit or stash them.',
    );
    const dirty = runAll(['echo d >> a.txt'], forked(false)).state;
    expect(gitText(execute(dirty, 'git rebase main'))).toBe(
      'error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.',
    );
  });

  it('stops on a conflict, shows progress in status and continues', () => {
    const r = execute(forked(true), 'git rebase main');
    expect(r.exitCode).toBe(1);
    expect(gitText(r).split('\n').at(-1)).toMatch(
      /^Could not apply [0-9a-f]{7}\.\.\. # feature one$/,
    );
    expect(r.state.git!.head.kind).toBe('detached');
    const status = gitText(execute(r.state, 'git status'));
    expect(status).toMatch(/^interactive rebase in progress; onto [0-9a-f]{7}\n/);
    expect(status).toContain("You are currently rebasing branch 'feature' on");
    expect(status).toContain('Next command to do (1 remaining command):');
    expect(gitText(execute(r.state, 'git branch')).split('\n')[0]).toBe(
      '* (no branch, rebasing feature)',
    );
    expect(gitText(execute(r.state, 'git rebase --continue'))).toBe(
      'a.txt: needs merge\nYou must edit all merge conflicts and then\nmark them as resolved using git add',
    );
    expect(execute(r.state, 'git switch main').exitCode).toBe(128);

    const fixed = runAll(
      [
        'echo title > a.txt',
        'echo >> a.txt',
        'echo line1 >> a.txt',
        'echo main >> a.txt',
        'echo feat >> a.txt',
        'git add a.txt',
      ],
      r.state,
    ).state;
    const done = execute(fixed, 'git rebase --continue');
    expect(done.exitCode).toBe(0);
    expect(gitText(done)).toMatch(
      /^\[detached HEAD [0-9a-f]{7}\] feature one\n 1 file changed, 1 insertion\(\+\)\nSuccessfully rebased and updated refs\/heads\/feature\.$/,
    );
    expect(subjects(done.state, 'feature')).toEqual([
      'feature two',
      'feature one',
      'main work',
      'one',
    ]);
    expect(done.state.git!.merge).toBeUndefined();
  });

  it('--skip drops the clashing commit', () => {
    const stopped = execute(forked(true), 'git rebase main').state;
    const r = execute(stopped, 'git rebase --skip');
    expect(r.exitCode).toBe(0);
    expect(subjects(r.state, 'feature')).toEqual(['feature two', 'main work', 'one']);
  });

  it('--abort goes back to the original branch', () => {
    const start = forked(true);
    const stopped = execute(start, 'git rebase main').state;
    const r = execute(stopped, 'git rebase --abort');
    expect(r.exitCode).toBe(0);
    expect(r.state.git!.head).toEqual(start.git!.head);
    expect(r.state.git!.branches).toEqual(start.git!.branches);
    expect(r.state.worktree).toEqual(start.worktree);
    expect(r.state.git!.sequence).toBeUndefined();
  });

  it('moves part of a branch with --onto', () => {
    const r = execute(forked(false), 'git rebase --onto main feature~1');
    expect(r.exitCode).toBe(0);
    expect(subjects(r.state, 'feature')).toEqual(['feature two', 'main work', 'one']);
  });

  it('explains missing and unknown upstreams', () => {
    expect(execute(forked(false), 'git rebase').exitCode).toBe(1);
    expect(gitText(execute(forked(false), 'git rebase nope'))).toBe(
      "fatal: invalid upstream 'nope'",
    );
    expect(gitText(execute(forked(false), 'git rebase --continue'))).toBe(
      'fatal: no rebase in progress',
    );
    expect(execute(forked(false), 'git rebase -i main').exitCode).toBe(128);
  });
});
