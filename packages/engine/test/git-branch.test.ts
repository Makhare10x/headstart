import { describe, expect, it } from 'vitest';
import { createRepoState, execute, getStatus, shortHash } from '../src/index';
import { gitText, runAll, tips } from './helpers';

const oneCommit = () =>
  runAll(['git init', 'echo hi > a.txt', 'git add .', 'git commit -m one'], createRepoState());

describe('git branch', () => {
  it('creates a branch at HEAD without moving HEAD', () => {
    const base = oneCommit();
    const r = execute(base.state, 'git branch feature');
    const hash = base.state.git!.branches.main!;
    expect(r.exitCode).toBe(0);
    expect(gitText(r)).toBe('');
    expect(r.state.git!.branches.feature).toBe(hash);
    expect(r.state.git!.head).toEqual({ kind: 'branch', name: 'main' });
    expect(r.events).toEqual([{ type: 'branch-created', name: 'feature', hash }]);
  });

  it('lists branches with a star on the current one', () => {
    const r = runAll(['git branch feature', 'git branch'], oneCommit().state);
    expect(gitText(r)).toBe('  feature\n* main');
  });

  it('needs a commit first', () => {
    const r = execute(runAll(['git init']).state, 'git branch feature');
    expect(r.exitCode).toBe(128);
    expect(gitText(r)).toBe("fatal: not a valid object name: 'main'");
    expect(tips(r)[0]).toMatch(/first commit/);
  });

  it('refuses duplicates and bad names', () => {
    const state = runAll(['git branch feature'], oneCommit().state).state;
    expect(gitText(execute(state, 'git branch feature'))).toBe(
      "fatal: a branch named 'feature' already exists",
    );
    expect(gitText(execute(state, 'git branch "my branch"'))).toBe(
      "fatal: 'my branch' is not a valid branch name",
    );
    expect(gitText(execute(state, 'git branch bad..name'))).toBe(
      "fatal: 'bad..name' is not a valid branch name",
    );
  });

  it('deletes merged branches and protects unmerged work', () => {
    const base = oneCommit().state;
    const merged = runAll(['git branch feature', 'git branch -d feature'], base);
    expect(gitText(merged)).toBe(
      `Deleted branch feature (was ${shortHash(base.git!.branches.main!)}).`,
    );
    expect(merged.state.git!.branches.feature).toBeUndefined();
    expect(merged.events[0]).toMatchObject({ type: 'branch-deleted', name: 'feature' });

    const ahead = runAll(
      ['git switch -c feature', 'echo more >> a.txt', 'git commit -am two', 'git switch main'],
      base,
    ).state;
    const refused = execute(ahead, 'git branch -d feature');
    expect(refused.exitCode).toBe(1);
    expect(gitText(refused)).toBe(
      "error: the branch 'feature' is not fully merged\nhint: If you are sure you want to delete it, run 'git branch -D feature'",
    );
    expect(execute(ahead, 'git branch -D feature').state.git!.branches.feature).toBeUndefined();
  });

  it('will not delete the current branch or a missing one', () => {
    const base = oneCommit().state;
    expect(gitText(execute(base, 'git branch -d main'))).toBe(
      "error: cannot delete branch 'main' used by worktree at '/home/learner/project'",
    );
    expect(gitText(execute(base, 'git branch -d nope'))).toBe("error: branch 'nope' not found");
  });
});

describe('git switch and git checkout', () => {
  it('switches to an existing branch', () => {
    const state = runAll(['git branch feature'], oneCommit().state).state;
    const r = execute(state, 'git switch feature');
    expect(gitText(r)).toBe("Switched to branch 'feature'");
    expect(r.state.git!.head).toEqual({ kind: 'branch', name: 'feature' });
    expect(r.events).toEqual([
      { type: 'head-moved', from: 'main', to: 'feature', hash: state.git!.branches.main },
    ]);
    expect(gitText(execute(r.state, 'git switch feature'))).toBe("Already on 'feature'");
  });

  it('creates and switches with -c and -b', () => {
    const base = oneCommit().state;
    const viaSwitch = execute(base, 'git switch -c feature');
    expect(gitText(viaSwitch)).toBe("Switched to a new branch 'feature'");
    expect(viaSwitch.events.map((e) => e.type)).toEqual(['branch-created', 'head-moved']);
    const viaCheckout = execute(base, 'git checkout -b feature');
    expect(viaCheckout.state.git!.head).toEqual({ kind: 'branch', name: 'feature' });
  });

  it('renames the unborn branch before the first commit', () => {
    const r = runAll(['git init', 'git switch -c trunk'], createRepoState());
    expect(r.state.git!.head).toEqual({ kind: 'branch', name: 'trunk' });
    expect(r.state.git!.branches).toEqual({});
  });

  it('reports missing branches like real Git', () => {
    const base = oneCommit().state;
    expect(gitText(execute(base, 'git switch nope'))).toBe('fatal: invalid reference: nope');
    expect(gitText(execute(base, 'git checkout nope'))).toBe(
      "error: pathspec 'nope' did not match any file(s) known to git",
    );
  });

  it('updates the working directory to the other branch', () => {
    const state = runAll(
      [
        'git switch -c feature',
        'echo new > b.txt',
        'git add b.txt',
        'git commit -m "add b"',
        'git switch main',
      ],
      oneCommit().state,
    ).state;
    expect(Object.keys(state.worktree)).toEqual(['a.txt']);
    const back = execute(state, 'git switch feature');
    expect(back.state.worktree['b.txt']).toBe('new\n');
    expect(back.events[0]).toEqual({ type: 'file-written', path: 'b.txt', created: true });
  });

  it('carries uncommitted changes over when it is safe', () => {
    const state = runAll(['git branch feature', 'echo more >> a.txt'], oneCommit().state).state;
    const r = execute(state, 'git switch feature');
    expect(gitText(r)).toBe("M\ta.txt\nSwitched to branch 'feature'");
    expect(getStatus(r.state)!.unstaged).toEqual([{ path: 'a.txt', change: 'modified' }]);
  });

  it('stops when local changes would be overwritten', () => {
    const state = runAll(
      [
        'git switch -c feature',
        'echo f >> a.txt',
        'git commit -am f',
        'git switch main',
        'echo m >> a.txt',
      ],
      oneCommit().state,
    ).state;
    const r = execute(state, 'git switch feature');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toBe(
      [
        'error: Your local changes to the following files would be overwritten by checkout:',
        '\ta.txt',
        'Please commit your changes or stash them before you switch branches.',
        'Aborting',
      ].join('\n'),
    );
    expect(r.state.git!.head).toEqual({ kind: 'branch', name: 'main' });
  });

  it('stops when an untracked file would be overwritten', () => {
    const state = runAll(
      [
        'git switch -c feature',
        'echo f > b.txt',
        'git add b.txt',
        'git commit -m b',
        'git switch main',
        'echo mine > b.txt',
      ],
      oneCommit().state,
    ).state;
    const r = execute(state, 'git switch feature');
    expect(r.exitCode).toBe(1);
    expect(gitText(r).split('\n')[0]).toBe(
      'error: The following untracked working tree files would be overwritten by checkout:',
    );
  });

  it('shows branches in git log decorations', () => {
    const r = runAll(['git branch feature', 'git log --oneline'], oneCommit().state);
    expect(gitText(r)).toMatch(/\(HEAD -> main, feature\) one$/);
  });
});
