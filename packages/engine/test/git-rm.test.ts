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

describe('git rm', () => {
  it('removes a file from the working directory and stages the deletion', () => {
    const r = runAll(['git rm a.txt'], committed());
    expect(gitText(r)).toBe("rm 'a.txt'");
    expect(r.state.worktree['a.txt']).toBeUndefined();
    expect(getStatus(r.state)!.staged).toEqual([{ path: 'a.txt', change: 'deleted' }]);
    expect(r.events).toEqual([{ type: 'file-removed', path: 'a.txt', cached: false }]);
  });

  it('keeps the working copy with --cached, so the file becomes untracked', () => {
    const r = runAll(['git rm --cached a.txt'], committed());
    expect(gitText(r)).toBe("rm 'a.txt'");
    expect(r.state.worktree['a.txt']).toBe('a\n');
    const status = getStatus(r.state)!;
    expect(status.staged).toEqual([{ path: 'a.txt', change: 'deleted' }]);
    expect(status.untracked).toEqual(['a.txt']);
    expect(r.events).toEqual([{ type: 'file-removed', path: 'a.txt', cached: true }]);
    expect(tips(r)).toHaveLength(1);
  });

  it('refuses a folder without -r and removes it with -r', () => {
    const refused = execute(committed(), 'git rm src');
    expect(refused.exitCode).toBe(128);
    expect(gitText(refused)).toBe("fatal: not removing 'src' recursively without -r");

    const r = runAll(['git rm -r src'], committed());
    expect(gitText(r)).toBe("rm 'src/c.js'\nrm 'src/d.js'");
    expect(Object.keys(r.state.worktree).sort()).toEqual(['a.txt', 'b.txt']);
  });

  it('fails on untracked or missing files and changes nothing', () => {
    const state = runAll(['echo n > n.txt'], committed()).state;
    for (const name of ['n.txt', 'nope.txt']) {
      const r = execute(state, `git rm a.txt ${name}`);
      expect(r.exitCode).toBe(128);
      expect(gitText(r)).toBe(`fatal: pathspec '${name}' did not match any files`);
      expect(r.state).toEqual(state);
    }
    expect(tips(execute(state, 'git rm n.txt'))[0]).toContain('rm n.txt');
  });

  it('exits with 0 for an unmatched path with --ignore-unmatch', () => {
    const r = runAll(['git rm --ignore-unmatch nope.txt a.txt'], committed());
    expect(gitText(r)).toBe("rm 'a.txt'");
  });

  it('protects local modifications', () => {
    const state = runAll(['echo x >> a.txt', 'echo x >> b.txt'], committed()).state;
    const r = execute(state, 'git rm a.txt b.txt');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toBe(
      [
        'error: the following files have local modifications:',
        '    a.txt',
        '    b.txt',
        '(use --cached to keep the file, or -f to force removal)',
      ].join('\n'),
    );
    expect(r.state).toEqual(state);
    expect(runAll(['git rm --cached a.txt'], state).state.worktree['a.txt']).toBe('a\nx\n');
    expect(runAll(['git rm -f a.txt'], state).state.worktree['a.txt']).toBeUndefined();
  });

  it('protects staged changes, and changes in both places even with --cached', () => {
    const staged = runAll(['echo x >> a.txt', 'git add a.txt'], committed()).state;
    expect(gitText(execute(staged, 'git rm a.txt'))).toBe(
      [
        'error: the following file has changes staged in the index:',
        '    a.txt',
        '(use --cached to keep the file, or -f to force removal)',
      ].join('\n'),
    );
    expect(execute(staged, 'git rm --cached a.txt').exitCode).toBe(0);

    const both = runAll(['echo y >> a.txt'], staged).state;
    const r = execute(both, 'git rm --cached a.txt');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toBe(
      [
        'error: the following file has staged content different from both the',
        'file and the HEAD:',
        '    a.txt',
        '(use -f to force removal)',
      ].join('\n'),
    );
  });

  it('treats a newly added file as a staged change', () => {
    const state = runAll(['echo n > n.txt', 'git add n.txt'], committed()).state;
    expect(execute(state, 'git rm n.txt').exitCode).toBe(1);
    const r = runAll(['git rm --cached n.txt'], state);
    expect(getStatus(r.state)!.untracked).toEqual(['n.txt']);
    expect(getStatus(r.state)!.staged).toEqual([]);
    expect(tips(r)).toEqual([]);
  });

  it('stages a file already deleted with plain rm', () => {
    const r = runAll(['rm a.txt', 'git rm a.txt'], committed());
    expect(gitText(r)).toBe("rm 'a.txt'");
    expect(getStatus(r.state)!.staged).toEqual([{ path: 'a.txt', change: 'deleted' }]);
  });

  it('prints but changes nothing with -n, and prints nothing with -q', () => {
    const state = committed();
    const dry = runAll(['git rm -n a.txt'], state);
    expect(gitText(dry)).toBe("rm 'a.txt'");
    expect(dry.state).toEqual(state);
    expect(dry.events).toEqual([]);
    const quiet = runAll(['git rm -rq src'], state);
    expect(gitText(quiet)).toBe('');
    expect(quiet.state.worktree['src/c.js']).toBeUndefined();
  });

  it('removes everything with -r .', () => {
    const r = runAll(['git rm -r .'], committed());
    expect(r.state.worktree).toEqual({});
    expect(r.state.git!.index).toEqual({});
  });

  it('reports usage errors like real Git', () => {
    const none = execute(committed(), 'git rm');
    expect(none.exitCode).toBe(128);
    expect(gitText(none)).toBe('fatal: No pathspec was given. Which files should I remove?');

    const bad = execute(committed(), 'git rm -x a.txt');
    expect(bad.exitCode).toBe(129);
    expect(bad.output[0]!.text).toBe("error: unknown switch `x'");

    const outside = execute(committed(), 'git rm ../x');
    expect(outside.exitCode).toBe(128);
    expect(gitText(outside)).toBe(
      "fatal: ../x: '../x' is outside repository at '/home/learner/project'",
    );
  });

  it('settles a merge conflict by removing the file', () => {
    const conflicted = runAll(
      [
        'git switch -c side',
        'echo side > a.txt',
        'git commit -am "Side"',
        'git switch main',
        'echo main > a.txt',
        'git commit -am "Main"',
      ],
      committed(),
    ).state;
    const merging = execute(conflicted, 'git merge side');
    expect(merging.exitCode).toBe(1);
    const r = runAll(['git rm a.txt'], merging.state);
    expect(r.state.git!.merge!.conflicts).toEqual({});
    expect(r.events[0]).toEqual({ type: 'conflict-resolved', path: 'a.txt' });
    expect(runAll(['git commit -m "Merge"'], r.state).state.git!.merge).toBeUndefined();
  });
});
