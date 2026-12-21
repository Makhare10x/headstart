import { describe, expect, it } from 'vitest';
import { createRepoState, execute, getStatus } from '../src/index';
import { gitText, runAll, tips } from './helpers';

const committed = () =>
  runAll(
    ['git init', 'git add .', 'git commit -m "First"'],
    createRepoState({
      files: { 'a.txt': 'a\n', 'b.txt': 'b\n', 'src/c.js': 'c\n', 'src/d.js': 'd\n' },
    }),
  ).state;

describe('git mv', () => {
  it('renames a file in the working directory and the staging area', () => {
    const r = runAll(['git mv a.txt z.txt'], committed());
    expect(gitText(r)).toBe('');
    expect(r.state.worktree['z.txt']).toBe('a\n');
    expect(r.state.worktree['a.txt']).toBeUndefined();
    expect(getStatus(r.state)!.staged).toEqual([
      { path: 'a.txt', change: 'deleted' },
      { path: 'z.txt', change: 'added' },
    ]);
    expect(r.events).toEqual([{ type: 'file-moved', from: 'a.txt', to: 'z.txt' }]);
  });

  it('moves files into an existing folder', () => {
    const r = runAll(['git mv a.txt b.txt src'], committed());
    expect(Object.keys(r.state.worktree).sort()).toEqual([
      'src/a.txt',
      'src/b.txt',
      'src/c.js',
      'src/d.js',
    ]);
    expect(Object.keys(r.state.git!.index).sort()).toEqual(Object.keys(r.state.worktree).sort());
  });

  it('moves a whole folder, untracked files included', () => {
    const r = runAll(['echo u > src/u.txt', 'git mv src lib'], committed());
    expect(r.events).toEqual([
      { type: 'file-moved', from: 'src/c.js', to: 'lib/c.js' },
      { type: 'file-moved', from: 'src/d.js', to: 'lib/d.js' },
      { type: 'file-moved', from: 'src/u.txt', to: 'lib/u.txt' },
    ]);
    expect(r.state.worktree['lib/u.txt']).toBe('u\n');
    expect(getStatus(r.state)!.untracked).toEqual(['lib/u.txt']);
  });

  it('moves a folder file up to the top with .', () => {
    const r = runAll(['git mv src/c.js .'], committed());
    expect(r.state.worktree['c.js']).toBe('c\n');
  });

  it('keeps unstaged edits on the moved file', () => {
    const r = runAll(['echo x >> a.txt', 'git mv a.txt w.txt'], committed());
    expect(r.state.worktree['w.txt']).toBe('a\nx\n');
    expect(getStatus(r.state)!.unstaged).toEqual([{ path: 'w.txt', change: 'modified' }]);
  });

  it('refuses to overwrite unless -f', () => {
    const state = committed();
    const r = execute(state, 'git mv a.txt b.txt');
    expect(r.exitCode).toBe(128);
    expect(gitText(r)).toBe('fatal: destination exists, source=a.txt, destination=b.txt');
    expect(r.state).toEqual(state);
    expect(tips(r)).toHaveLength(1);

    const forced = runAll(['git mv -f a.txt b.txt'], state);
    expect(forced.state.worktree).toEqual({ 'b.txt': 'a\n', 'src/c.js': 'c\n', 'src/d.js': 'd\n' });
    expect(getStatus(forced.state)!.staged).toEqual([
      { path: 'a.txt', change: 'deleted' },
      { path: 'b.txt', change: 'modified' },
    ]);
  });

  it('explains every way a move can fail, like real Git', () => {
    const state = runAll(['echo n > n.txt'], committed()).state;
    const cases: [string, string][] = [
      ['git mv nope.txt x.txt', 'fatal: bad source, source=nope.txt, destination=x.txt'],
      ['git mv n.txt m.txt', 'fatal: not under version control, source=n.txt, destination=m.txt'],
      [
        'git mv a.txt a.txt',
        'fatal: can not move directory into itself, source=a.txt, destination=a.txt',
      ],
      [
        'git mv src src/inner',
        'fatal: can not move directory into itself, source=src, destination=src/inner',
      ],
      ['git mv a.txt src/c.js', 'fatal: destination exists, source=a.txt, destination=src/c.js'],
      ['git mv a.txt b.txt c.txt', "fatal: destination 'c.txt' is not a directory"],
      [
        'git mv a.txt b.txt/',
        'fatal: destination directory does not exist, source=a.txt, destination=b.txt/',
      ],
      ['git mv a.txt newdir/x.txt', "fatal: renaming 'a.txt' failed: No such file or directory"],
      ['git mv a.txt ../x', "fatal: '../x' is outside repository at '/home/learner/project'"],
    ];
    for (const [line, message] of cases) {
      const r = execute(state, line);
      expect(r.exitCode, line).toBe(128);
      expect(gitText(r), line).toBe(message);
      expect(r.state, line).toEqual(state);
    }
  });

  it('skips the sources it cannot move with -k', () => {
    const r = runAll(['git mv -k nope.txt b.txt src'], committed());
    expect(r.state.worktree['src/b.txt']).toBe('b\n');
  });

  it('prints what it would do with -n and -v', () => {
    const state = committed();
    const dry = runAll(['git mv -n a.txt q.txt'], state);
    expect(gitText(dry)).toBe("Checking rename of 'a.txt' to 'q.txt'\nRenaming a.txt to q.txt");
    expect(dry.state).toEqual(state);
    const verbose = runAll(['git mv -v a.txt q.txt'], state);
    expect(gitText(verbose)).toBe('Renaming a.txt to q.txt');
    expect(verbose.state.worktree['q.txt']).toBe('a\n');
  });

  it('shows usage for missing arguments or unknown switches', () => {
    for (const line of ['git mv', 'git mv a.txt', 'git mv -x a.txt b.txt']) {
      const r = execute(committed(), line);
      expect(r.exitCode, line).toBe(129);
    }
    expect(execute(committed(), 'git mv -x a b').output[0]!.text).toBe("error: unknown switch `x'");
  });

  it('records the rename in the next commit', () => {
    const r = runAll(['git mv a.txt notes/../z.txt', 'git commit -m "Rename"'], committed());
    const head = r.state.git!.branches.main!;
    expect(Object.keys(r.state.git!.commits[head]!.files).sort()).toEqual([
      'b.txt',
      'src/c.js',
      'src/d.js',
      'z.txt',
    ]);
  });
});
