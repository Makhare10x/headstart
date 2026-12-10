import { describe, expect, it } from 'vitest';
import { resolveRevision } from '../src/core';
import { createRepoState, execute, type RepoState, shortHash } from '../src/index';
import { gitText, runAll, tips } from './helpers';

/** main: c1 - c2 - c3 */
const threeCommits = (): RepoState =>
  runAll([
    'git init',
    'echo 1 > a.txt',
    'git add a.txt',
    'git commit -m c1',
    'echo 2 >> a.txt',
    'git commit -am c2',
    'echo 3 >> a.txt',
    'git commit -am c3',
  ]).state;

const hashOf = (state: RepoState, message: string) =>
  Object.values(state.git!.commits).find((c) => c.message === message)!.hash;

describe('revision names', () => {
  it('walks back with ~n and ^n', () => {
    const state = threeCommits();
    const repo = state.git!;
    expect(resolveRevision(repo, 'HEAD')).toBe(hashOf(state, 'c3'));
    expect(resolveRevision(repo, 'HEAD~')).toBe(hashOf(state, 'c2'));
    expect(resolveRevision(repo, 'HEAD~2')).toBe(hashOf(state, 'c1'));
    expect(resolveRevision(repo, 'main^^')).toBe(hashOf(state, 'c1'));
    expect(resolveRevision(repo, '@~1^0')).toBe(hashOf(state, 'c2'));
    expect(resolveRevision(repo, `${hashOf(state, 'c3').slice(0, 7)}~1`)).toBe(hashOf(state, 'c2'));
    expect(resolveRevision(repo, 'HEAD~3')).toBeNull();
    expect(resolveRevision(repo, 'HEAD^2')).toBeNull();
    expect(resolveRevision(repo, '~1')).toBeNull();
  });
});

describe('detached HEAD', () => {
  it('git checkout <commit> detaches HEAD with Git advice and a tip', () => {
    const start = threeCommits();
    const r = execute(start, 'git checkout HEAD~1');
    expect(r.exitCode).toBe(0);
    expect(r.state.git!.head).toEqual({ kind: 'detached', hash: hashOf(start, 'c2') });
    expect(r.state.worktree['a.txt']).toBe('1\n2\n');
    const out = gitText(r).split('\n');
    expect(out[0]).toBe("Note: switching to 'HEAD~1'.");
    expect(out).toContain('  git switch -c <new-branch-name>');
    expect(out.at(-1)).toBe(`HEAD is now at ${shortHash(hashOf(start, 'c2'))} c2`);
    expect(tips(r)[0]).toMatch(/HEAD now points at a commit/);
    expect(r.events).toContainEqual({
      type: 'head-moved',
      from: 'main',
      to: shortHash(hashOf(start, 'c2')),
      hash: hashOf(start, 'c2'),
      detached: true,
    });
  });

  it('shows the detached state in status and branch', () => {
    const r = runAll(['git checkout HEAD~2', 'git status'], threeCommits());
    const c1 = shortHash(hashOf(r.state, 'c1'));
    expect(gitText(r).split('\n')[0]).toBe(`HEAD detached at ${c1}`);
    expect(gitText(execute(r.state, 'git branch'))).toBe(`* (HEAD detached at ${c1})\n  main`);
  });

  it('git switch needs --detach for a commit', () => {
    const start = threeCommits();
    const refused = execute(start, 'git switch HEAD~1');
    expect(refused.exitCode).toBe(128);
    expect(gitText(refused)).toBe(
      "fatal: a branch is expected, got commit 'HEAD~1'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.",
    );
    expect(refused.state).toEqual(start);

    const r = execute(start, 'git switch --detach HEAD~1');
    expect(gitText(r)).toBe(`HEAD is now at ${shortHash(hashOf(start, 'c2'))} c2`);
    expect(execute(start, 'git switch -d main').state.git!.head.kind).toBe('detached');
  });

  it('goes back with git switch - and says where HEAD was', () => {
    const r = runAll(['git checkout HEAD~1', 'git switch -'], threeCommits());
    expect(r.state.git!.head).toEqual({ kind: 'branch', name: 'main' });
    expect(gitText(r)).toBe(
      `Previous HEAD position was ${shortHash(hashOf(r.state, 'c2'))} c2\nSwitched to branch 'main'`,
    );
    expect(r.state.worktree['a.txt']).toBe('1\n2\n3\n');
  });

  it('commits on a detached HEAD and warns when leaving them behind', () => {
    const r = runAll(
      ['git checkout HEAD~1', 'echo x >> a.txt', 'git commit -am exp', 'git switch main'],
      threeCommits(),
    );
    const exp = shortHash(hashOf(r.state, 'exp'));
    expect(gitText(r)).toBe(
      [
        'Warning: you are leaving 1 commit behind, not connected to',
        'any of your branches:',
        '',
        `  ${exp} exp`,
        '',
        'If you want to keep it by creating a new branch, this may be a good time',
        'to do so with:',
        '',
        ` git branch <new-branch-name> ${exp}`,
        '',
        "Switched to branch 'main'",
      ].join('\n'),
    );
    expect(tips(r)[0]).toMatch(new RegExp(`git branch <name> ${exp}`));
  });

  it('keeps detached work by creating a branch with switch -c', () => {
    const r = runAll(
      ['git checkout HEAD~1', 'echo x >> a.txt', 'git commit -am exp', 'git switch -c keep'],
      threeCommits(),
    );
    expect(r.state.git!.head).toEqual({ kind: 'branch', name: 'keep' });
    expect(r.state.git!.branches.keep).toBe(hashOf(r.state, 'exp'));
    const back = execute(r.state, 'git switch main');
    expect(gitText(back)).toBe("Switched to branch 'main'");
  });

  it('lists four lost commits and a count when there are more than five', () => {
    const lines = ['git checkout HEAD~2'];
    for (let i = 1; i <= 6; i++) lines.push(`echo ${i} >> a.txt`, `git commit -am e${i}`);
    lines.push('git switch main');
    const out = gitText(runAll(lines, threeCommits())).split('\n');
    expect(out[0]).toBe('Warning: you are leaving 6 commits behind, not connected to');
    expect(out.slice(3, 8).map((l) => l.replace(/[0-9a-f]{7}/, 'H'))).toEqual([
      '  H e6',
      '  H e5',
      '  H e4',
      '  H e3',
      ' ... and 2 more.',
    ]);
  });

  it('does nothing when HEAD is already on that commit', () => {
    const start = runAll(['git checkout --detach main'], threeCommits()).state;
    const r = execute(start, 'git checkout HEAD');
    expect(gitText(r)).toBe('');
    expect(r.events).toEqual([]);
  });

  it('stays on the branch for git checkout HEAD, like Git', () => {
    const start = threeCommits();
    for (const line of ['git checkout HEAD', 'git checkout @']) {
      const r = execute(start, line);
      expect(r.exitCode).toBe(0);
      expect(gitText(r)).toBe('');
      expect(r.state.git!.head).toEqual({ kind: 'branch', name: 'main' });
    }
    const r = execute(start, 'git switch HEAD');
    expect(r.exitCode).toBe(128);
    expect(gitText(r).split('\n')[0]).toBe("fatal: a branch is expected, got 'refs/heads/main'");
    expect(execute(start, 'git switch --detach HEAD').state.git!.head.kind).toBe('detached');
  });

  it('refuses to move when local changes would be lost', () => {
    const start = runAll(['echo dirty >> a.txt'], threeCommits()).state;
    const r = execute(start, 'git checkout HEAD~1');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toMatch(/would be overwritten by checkout/);
    expect(r.state).toEqual(start);
  });

  it('reports unknown commits and - with no history like Git', () => {
    const start = threeCommits();
    expect(gitText(execute(start, 'git checkout HEAD~10'))).toBe(
      "error: pathspec 'HEAD~10' did not match any file(s) known to git",
    );
    expect(tips(execute(start, 'git checkout HEAD~10'))[0]).toMatch(/git log --oneline/);
    expect(gitText(execute(start, 'git switch --detach abcdef1'))).toBe(
      'fatal: invalid reference: abcdef1',
    );
    expect(gitText(execute(start, 'git switch -'))).toBe('fatal: invalid reference: @{-1}');
    expect(execute(start, 'git checkout -').exitCode).toBe(1);
  });

  it('creates a branch at an older commit', () => {
    const start = threeCommits();
    const r = execute(start, 'git branch old HEAD~2');
    expect(r.state.git!.branches.old).toBe(hashOf(start, 'c1'));
  });

  it('works before the first commit only for branches', () => {
    const r = runAll(['git init'], createRepoState());
    expect(execute(r.state, 'git checkout HEAD~1').exitCode).toBe(1);
  });
});
