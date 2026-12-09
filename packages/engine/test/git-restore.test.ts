import { describe, expect, it } from 'vitest';
import { createRepoState, execute, getStatus, isClean } from '../src/index';
import { gitText, runAll, tips } from './helpers';

const committed = () =>
  runAll(
    ['git init', 'git add .', 'git commit -m "First"'],
    createRepoState({ files: { 'a.txt': 'a\n', 'src/b.js': 'b\n' } }),
  ).state;

describe('git restore', () => {
  it('discards a change in the working directory', () => {
    const r = runAll(['echo oops >> a.txt', 'git restore a.txt'], committed());
    expect(gitText(r)).toBe('');
    expect(r.state.worktree['a.txt']).toBe('a\n');
    expect(isClean(getStatus(r.state)!)).toBe(true);
    expect(r.events).toEqual([{ type: 'file-restored', path: 'a.txt', created: false }]);
  });

  it('brings back a deleted file', () => {
    const r = runAll(['rm a.txt', 'git restore a.txt'], committed());
    expect(r.state.worktree['a.txt']).toBe('a\n');
    expect(r.events).toEqual([{ type: 'file-restored', path: 'a.txt', created: true }]);
  });

  it('restores from the staging area, so staged changes stay', () => {
    const r = runAll(
      ['echo staged >> a.txt', 'git add a.txt', 'echo later >> a.txt', 'git restore a.txt'],
      committed(),
    );
    expect(r.state.worktree['a.txt']).toBe('a\nstaged\n');
    expect(getStatus(r.state)!.staged).toEqual([{ path: 'a.txt', change: 'modified' }]);
  });

  it('unstages with --staged and keeps the working copy', () => {
    const r = runAll(
      ['echo more >> a.txt', 'git add a.txt', 'git restore --staged a.txt'],
      committed(),
    );
    expect(r.state.worktree['a.txt']).toBe('a\nmore\n');
    const status = getStatus(r.state)!;
    expect(status.staged).toEqual([]);
    expect(status.unstaged).toEqual([{ path: 'a.txt', change: 'modified' }]);
    expect(r.events).toEqual([{ type: 'file-unstaged', path: 'a.txt' }]);
  });

  it('unstages a new file, which becomes untracked again', () => {
    const r = runAll(
      ['echo s > secret.txt', 'git add secret.txt', 'git restore --staged secret.txt'],
      committed(),
    );
    expect(r.state.worktree['secret.txt']).toBe('s\n');
    expect(getStatus(r.state)!.untracked).toEqual(['secret.txt']);
  });

  it('resets both areas with -SW, removing a file the last commit does not have', () => {
    const r = runAll(
      [
        'echo s > new.txt',
        'git add new.txt',
        'echo x >> a.txt',
        'git add a.txt',
        'git restore -SW .',
      ],
      committed(),
    );
    expect(r.state.worktree).toEqual(committed().worktree);
    expect(isClean(getStatus(r.state)!)).toBe(true);
  });

  it('restores whole folders and leaves untracked files alone', () => {
    const r = runAll(['echo x >> src/b.js', 'echo u > u.txt', 'git restore .'], committed());
    expect(r.state.worktree['src/b.js']).toBe('b\n');
    expect(r.state.worktree['u.txt']).toBe('u\n');
  });

  it('restores from another commit with --source', () => {
    const start = runAll(['echo two >> a.txt', 'git commit -am "Second"'], committed()).state;
    const first = Object.values(start.git!.commits).find((c) => c.message === 'First')!;
    const r = execute(start, `git restore --source=${first.hash.slice(0, 7)} a.txt`);
    expect(r.state.worktree['a.txt']).toBe('a\n');
    expect(r.state.git!.index).toEqual(start.git!.index);
  });

  it('needs a path', () => {
    const r = execute(committed(), 'git restore');
    expect(r.exitCode).toBe(128);
    expect(gitText(r)).toBe('fatal: you must specify path(s) to restore');
  });

  it('changes nothing when one path is unknown', () => {
    const start = runAll(['echo x >> a.txt', 'echo u > u.txt'], committed()).state;
    for (const line of ['git restore a.txt nope.txt', 'git restore u.txt']) {
      const r = execute(start, line);
      expect(r.exitCode).toBe(1);
      expect(gitText(r)).toMatch(
        /^error: pathspec '(nope|u)\.txt' did not match any file\(s\) known to git$/,
      );
      expect(r.state).toEqual(start);
    }
  });

  it('cannot unstage before the first commit, and explains why', () => {
    const r = runAll(['git init', 'git add a.txt'], createRepoState({ files: { 'a.txt': 'a\n' } }));
    const unstage = execute(r.state, 'git restore --staged a.txt');
    expect(unstage.exitCode).toBe(128);
    expect(gitText(unstage)).toBe("fatal: could not resolve 'HEAD'");
    expect(tips(unstage)).toHaveLength(1);
  });

  it('rejects unknown options and paths outside the project', () => {
    expect(execute(committed(), 'git restore --patch a.txt').exitCode).toBe(129);
    expect(execute(committed(), 'git restore ../x').exitCode).toBe(128);
  });
});
