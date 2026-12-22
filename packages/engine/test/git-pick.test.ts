import { describe, expect, it } from 'vitest';
import { createRepoState, execute, headCommit } from '../src/index';
import { gitText, runAll, tips } from './helpers';

/**
 * main: one. fix: "fix typo" (adds f.txt), then "feature" (adds a line to a.txt).
 * HEAD is back on main.
 */
const twoBranches = () =>
  runAll(
    [
      'git init',
      'git add .',
      'git commit -m one',
      'git switch -c fix',
      'echo fixed > f.txt',
      'git add f.txt',
      'git commit -m "fix typo"',
      'echo feat >> a.txt',
      'git commit -am feature',
      'git switch main',
    ],
    createRepoState({ files: { 'a.txt': 'title\n\nline1\n' } }),
  ).state;

/** Like `twoBranches`, plus a commit on main that clashes with "feature". */
const clashing = () =>
  runAll(['echo main >> a.txt', 'git commit -am mainline'], twoBranches()).state;

const log = (state: ReturnType<typeof twoBranches>) => {
  const repo = state.git!;
  const subjects: string[] = [];
  let hash: string | undefined = headCommit(repo)?.hash;
  while (hash) {
    subjects.push(repo.commits[hash]!.message.split('\n')[0]!);
    hash = repo.commits[hash]!.parents[0];
  }
  return subjects;
};

describe('git cherry-pick', () => {
  it('copies one commit onto the current branch, keeping its author date', () => {
    const start = twoBranches();
    const r = execute(start, 'git cherry-pick fix~1');
    expect(r.exitCode).toBe(0);
    const lines = gitText(r).split('\n');
    expect(lines[0]).toMatch(/^\[main [0-9a-f]{7}\] fix typo$/);
    expect(lines[1]).toBe(' Date: Tue Sep 1 09:01:00 2026 +0000');
    expect(lines.slice(2)).toEqual([
      ' 1 file changed, 1 insertion(+)',
      ' create mode 100644 f.txt',
    ]);
    expect(log(r.state)).toEqual(['fix typo', 'one']);
    const original = start.git!.branches.fix!;
    const event = r.events.find((e) => e.type === 'commit-created');
    expect(event).toMatchObject({ copies: start.git!.commits[original]!.parents[0] });
    expect(r.state.git!.reflog.at(-1)!.message).toBe('cherry-pick: fix typo');
  });

  it('copies several commits and ranges, oldest first', () => {
    const r = execute(twoBranches(), 'git cherry-pick main..fix');
    expect(r.exitCode).toBe(0);
    expect(log(r.state)).toEqual(['feature', 'fix typo', 'one']);
  });

  it('stops on a conflict and finishes with --continue', () => {
    const r = execute(clashing(), 'git cherry-pick fix');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toMatch(/CONFLICT \(content\): Merge conflict in a\.txt/);
    expect(gitText(r)).toMatch(/error: could not apply [0-9a-f]{7}\.\.\. feature/);
    expect(r.state.worktree['a.txt']).toMatch(/>>>>>>> [0-9a-f]{7} \(feature\)\n$/);
    expect(gitText(execute(r.state, 'git status'))).toContain(
      'You are currently cherry-picking commit',
    );
    expect(execute(r.state, 'git cherry-pick --continue').exitCode).toBe(128);

    const done = runAll(
      ['echo both > a.txt', 'git add a.txt', 'git cherry-pick --continue'],
      r.state,
    );
    expect(done.state.git!.merge).toBeUndefined();
    expect(log(done.state)).toEqual(['feature', 'mainline', 'one']);
    expect(done.state.git!.commits[headCommit(done.state.git!)!.hash]!.parents).toHaveLength(1);
  });

  it('can finish a conflicted pick with plain git commit', () => {
    const r = runAll(
      ['echo both > a.txt', 'git add a.txt', 'git commit'],
      execute(clashing(), 'git cherry-pick fix').state,
    );
    expect(log(r.state)[0]).toBe('feature');
    expect(r.state.git!.merge).toBeUndefined();
  });

  it('--abort puts everything back', () => {
    const start = clashing();
    const stopped = execute(start, 'git cherry-pick fix');
    const r = execute(stopped.state, 'git cherry-pick --abort');
    expect(r.exitCode).toBe(0);
    expect(r.state.worktree).toEqual(start.worktree);
    expect(r.state.git!.index).toEqual(start.git!.index);
    expect(r.state.git!.merge).toBeUndefined();
  });

  it('--skip drops the clashing commit and goes on with the rest', () => {
    const stopped = execute(clashing(), 'git cherry-pick fix~1 fix');
    expect(stopped.exitCode).toBe(1);
    const r = execute(stopped.state, 'git cherry-pick --skip');
    expect(r.exitCode).toBe(0);
    expect(log(r.state)).toEqual(['fix typo', 'mainline', 'one']);
    expect(r.state.git!.merge).toBeUndefined();
  });

  it('reports an empty pick and waits for --skip', () => {
    const once = runAll(['git cherry-pick fix~1'], twoBranches()).state;
    const r = execute(once, 'git cherry-pick fix~1');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toContain('The previous cherry-pick is now empty');
    const skipped = execute(r.state, 'git cherry-pick --skip');
    expect(skipped.exitCode).toBe(0);
    expect(skipped.state.git!.merge).toBeUndefined();
  });

  it('refuses with staged changes or local changes in the way', () => {
    const staged = runAll(['echo x > x.txt', 'git add x.txt'], twoBranches()).state;
    expect(gitText(execute(staged, 'git cherry-pick fix'))).toBe(
      'error: your local changes would be overwritten by cherry-pick.\nhint: commit your changes or stash them to proceed.\nfatal: cherry-pick failed',
    );
    const dirty = runAll(['echo y >> a.txt'], twoBranches()).state;
    const r = execute(dirty, 'git cherry-pick fix');
    expect(r.exitCode).toBe(128);
    expect(gitText(r)).toContain('would be overwritten by merge:\n\ta.txt');
    expect(r.state).toEqual(dirty);
  });

  it('says when nothing is in progress', () => {
    expect(gitText(execute(twoBranches(), 'git cherry-pick --abort'))).toBe(
      'error: no cherry-pick or revert in progress\nfatal: cherry-pick failed',
    );
    expect(execute(twoBranches(), 'git cherry-pick nope').exitCode).toBe(128);
  });
});

describe('git revert', () => {
  /** one, "add bug" (adds b.txt), two (a.txt grows). */
  const withBug = () =>
    runAll(
      [
        'git init',
        'git add .',
        'git commit -m one',
        'echo bug > b.txt',
        'git add b.txt',
        'git commit -m "add bug"',
        'echo line2 >> a.txt',
        'git commit -am two',
      ],
      createRepoState({ files: { 'a.txt': 'title\n\nline1\n' } }),
    ).state;

  it('adds a commit that undoes an older one', () => {
    const start = withBug();
    const r = execute(start, 'git revert HEAD~1 --no-edit');
    expect(r.exitCode).toBe(0);
    expect(gitText(r).split('\n')[0]).toMatch(/^\[main [0-9a-f]{7}\] Revert "add bug"$/);
    expect(r.state.worktree['b.txt']).toBeUndefined();
    const head = headCommit(r.state.git!)!;
    const bug = start.git!.commits[start.git!.branches.main!]!.parents[0]!;
    expect(head.message).toBe(`Revert "add bug"\n\nThis reverts commit ${bug}.`);
    expect(r.events).toContainEqual(
      expect.objectContaining({ type: 'commit-created', reverts: bug }),
    );
    expect(log(r.state)).toHaveLength(4);
  });

  it('calls a revert of a revert "Reapply"', () => {
    const r = runAll(['git revert HEAD~1', 'git revert HEAD'], withBug());
    expect(headCommit(r.state.git!)!.message.split('\n')[0]).toBe('Reapply "add bug"');
    expect(r.state.worktree['b.txt']).toBe('bug\n');
  });

  it('prints the status when there is nothing to undo', () => {
    const r = execute(runAll(['git revert HEAD~1'], withBug()).state, 'git revert HEAD~2');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toBe('On branch main\nnothing to commit, working tree clean');
  });

  it('stops on a conflict, labels "parent of", and aborts cleanly', () => {
    const start = runAll(
      [
        'echo title > a.txt',
        'echo >> a.txt',
        'echo line1 >> a.txt',
        'echo line3 >> a.txt',
        'git commit -am three',
      ],
      withBug(),
    ).state;
    const r = execute(start, 'git revert HEAD~1');
    expect(r.exitCode).toBe(1);
    expect(r.state.worktree['a.txt']).toMatch(/>>>>>>> parent of [0-9a-f]{7} \(two\)\n$/);
    const status = gitText(execute(r.state, 'git status'));
    expect(status).toContain('You are currently reverting commit');
    expect(status).toContain('(use "git restore --staged <file>..." to unstage)');
    const diff = gitText(execute(r.state, 'git diff'));
    expect(diff).toContain('diff --cc a.txt');
    const aborted = execute(r.state, 'git revert --abort');
    expect(aborted.state.worktree).toEqual(start.worktree);
    expect(aborted.state.git!.merge).toBeUndefined();
  });

  it('needs -m to revert a merge commit', () => {
    const merged = runAll(
      [
        'git switch -c side',
        'echo side > s.txt',
        'git add s.txt',
        'git commit -m side',
        'git switch main',
        'echo more >> a.txt',
        'git commit -am more',
        'git merge side',
      ],
      withBug(),
    ).state;
    const r = execute(merged, 'git revert HEAD');
    expect(r.exitCode).toBe(128);
    expect(gitText(r)).toMatch(/is a merge but no -m option was given\.\nfatal: revert failed$/);
    const ok = execute(merged, 'git revert -m 1 HEAD');
    expect(ok.exitCode).toBe(0);
    expect(ok.state.worktree['s.txt']).toBeUndefined();
    expect(tips(ok)).toEqual([]);
  });
});
