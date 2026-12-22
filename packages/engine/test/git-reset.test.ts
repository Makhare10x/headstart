import { describe, expect, it } from 'vitest';
import { createRepoState, execute, getStatus, headCommit } from '../src/index';
import { gitText, runAll, tips } from './helpers';

/** Three commits: one (a.txt), two (a.txt grows), three (adds c.txt). */
const threeCommits = () =>
  runAll([
    'git init',
    'echo a > a.txt',
    'git add .',
    'git commit -m one',
    'echo b >> a.txt',
    'git commit -am two',
    'echo c > c.txt',
    'git add c.txt',
    'git commit -m three',
  ]).state;

const subject = (state: ReturnType<typeof threeCommits>) =>
  headCommit(state.git!)!.message.split('\n')[0];

describe('git reset', () => {
  it('--soft moves the branch and keeps the changes staged', () => {
    const r = execute(threeCommits(), 'git reset --soft HEAD~1');
    expect(r.exitCode).toBe(0);
    expect(gitText(r)).toBe('');
    expect(subject(r.state)).toBe('two');
    expect(getStatus(r.state)!.staged).toEqual([{ path: 'c.txt', change: 'added' }]);
    expect(r.state.worktree['c.txt']).toBe('c\n');
    expect(r.events).toContainEqual(expect.objectContaining({ type: 'reset', mode: 'soft' }));
  });

  it('--mixed (the default) unstages the changes and lists modified files', () => {
    const r = execute(threeCommits(), 'git reset HEAD~2');
    expect(gitText(r)).toBe('Unstaged changes after reset:\nM\ta.txt');
    expect(subject(r.state)).toBe('one');
    const status = getStatus(r.state)!;
    expect(status.staged).toEqual([]);
    expect(status.unstaged).toEqual([{ path: 'a.txt', change: 'modified' }]);
    expect(status.untracked).toEqual(['c.txt']);
  });

  it('--hard makes the files match the commit and keeps untracked files', () => {
    const start = runAll(['echo note > note.txt', 'echo x >> a.txt'], threeCommits()).state;
    const r = execute(start, 'git reset --hard HEAD~2');
    expect(gitText(r)).toMatch(/^HEAD is now at [0-9a-f]{7} one$/);
    expect(r.state.worktree).toEqual({ 'a.txt': 'a\n', 'note.txt': 'note\n' });
    expect(getStatus(r.state)!.untracked).toEqual(['note.txt']);
    expect(tips(r)[0]).toContain('2 commits are no longer on any branch');
  });

  it('--hard removes a staged new file', () => {
    const start = runAll(['echo z > z.txt', 'git add z.txt'], threeCommits()).state;
    const r = execute(start, 'git reset --hard');
    expect(r.state.worktree['z.txt']).toBeUndefined();
    expect(r.state.git!.index['z.txt']).toBeUndefined();
    expect(tips(r)[0]).toContain('threw away your uncommitted changes');
  });

  it('with a path unstages just that file', () => {
    const start = runAll(['echo x >> a.txt', 'echo y >> c.txt', 'git add .'], threeCommits()).state;
    const r = execute(start, 'git reset a.txt');
    expect(gitText(r)).toBe('Unstaged changes after reset:\nM\ta.txt');
    expect(getStatus(r.state)!.staged).toEqual([{ path: 'c.txt', change: 'modified' }]);
    expect(subject(r.state)).toBe('three');
  });

  it('takes a path from another commit with <commit> -- <path>', () => {
    const r = execute(threeCommits(), 'git reset HEAD~2 -- a.txt');
    expect(r.exitCode).toBe(0);
    expect(getStatus(r.state)!.staged).toEqual([{ path: 'a.txt', change: 'modified' }]);
  });

  it('refuses --soft and --hard with paths', () => {
    const start = threeCommits();
    expect(gitText(execute(start, 'git reset --hard a.txt'))).toBe(
      'fatal: Cannot do hard reset with paths.',
    );
    expect(gitText(execute(start, 'git reset --soft -- a.txt'))).toBe(
      'fatal: Cannot do soft reset with paths.',
    );
  });

  it('calls an unknown name ambiguous', () => {
    const r = execute(threeCommits(), 'git reset --hard HEAD~5');
    expect(r.exitCode).toBe(128);
    expect(gitText(r)).toContain("fatal: ambiguous argument 'HEAD~5'");
  });

  it('writes the reflog entry like Git', () => {
    const r = execute(threeCommits(), 'git reset --hard HEAD~1');
    expect(r.state.git!.reflog.at(-1)!.message).toBe('reset: moving to HEAD~1');
  });

  it('ends a waiting merge', () => {
    const start = runAll(
      [
        'git init',
        'echo base > a.txt',
        'git add .',
        'git commit -m base',
        'git switch -c side',
        'echo side > a.txt',
        'git commit -am side',
        'git switch main',
        'echo main > a.txt',
        'git commit -am main',
      ],
      createRepoState(),
    ).state;
    const merged = execute(start, 'git merge side');
    expect(merged.state.git!.merge).toBeDefined();
    expect(gitText(execute(merged.state, 'git reset --soft'))).toBe(
      'fatal: Cannot do a soft reset in the middle of a merge.',
    );
    const r = execute(merged.state, 'git reset --hard');
    expect(r.state.git!.merge).toBeUndefined();
    expect(r.state.worktree['a.txt']).toBe('main\n');
  });

  it('never changes the state it was given', () => {
    const start = threeCommits();
    const copy = JSON.stringify(start);
    execute(start, 'git reset --hard HEAD~2');
    expect(JSON.stringify(start)).toBe(copy);
  });
});
