import { createRepoState, type ExecResult, execute, type RepoState } from '@headstart/engine';
import { describe, expect, it } from 'vitest';
import {
  checkGoals,
  findMistake,
  type Level,
  levelSchema,
  levels,
  localizeLevel,
} from '../src/index';

/** A command worked: it exited 0, or it is a `git merge` that stopped to let you fix conflicts. */
const worked = (line: string, result: ExecResult) =>
  result.exitCode === 0 || (line.startsWith('git merge') && result.state.git?.merge !== undefined);

function startState(level: Level): RepoState {
  let state = createRepoState({ files: level.start.files });
  for (const line of level.start.setup) {
    const result = execute(state, line);
    if (!worked(line, result)) throw new Error(`Level ${level.id} setup failed at "${line}"`);
    state = result.state;
  }
  return state;
}

describe('level files', () => {
  it('have unique ids in order', () => {
    const ids = levels.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('reject a broken level with a clear error', () => {
    const result = levelSchema.safeParse({ id: 'one', title: '' });
    expect(result.success).toBe(false);
  });

  describe.each(levels.map((l) => [l.id, l] as const))('level %s', (_id, level) => {
    it('is not already solved at the start', () => {
      expect(checkGoals(startState(level), level.goals).every(Boolean)).toBe(false);
    });

    it('has a complete Georgian translation', () => {
      const ka = level.translations.ka;
      expect(ka, 'missing translations.ka').toBeDefined();
      expect(ka!.goals).toHaveLength(level.goals.length);
      const localized = localizeLevel(level, 'ka');
      expect(localized.title).toBe(ka!.title);
      expect(localized.goals.map((g) => g.label)).toEqual(ka!.goals);
      expect(localizeLevel(level, 'fr')).toBe(level);
      expect(ka!.mistakes).toHaveLength(level.mistakes.length);
    });

    it.runIf(level.mistakes.length > 0)('explains its mistakes when they happen', () => {
      const start = startState(level);
      const atStart = checkGoals(start, level.goals);
      expect(findMistake(level.mistakes, atStart, atStart)).toBeUndefined();
      for (const mistake of level.mistakes) {
        expect(level.goals[mistake.goal], 'mistake points at a missing goal').toBeDefined();
        const after = execute(start, mistake.example);
        expect(worked(mistake.example, after), `"${mistake.example}" failed`).toBe(true);
        const now = checkGoals(after.state, level.goals);
        expect(findMistake(level.mistakes, atStart, now)).toBe(mistake);
      }
    });

    it('is solved by its solution within par', () => {
      let state = startState(level);
      for (const line of level.solution) {
        const result = execute(state, line);
        expect(worked(line, result), `"${line}" failed`).toBe(true);
        state = result.state;
      }
      expect(checkGoals(state, level.goals)).toEqual(level.goals.map(() => true));
      expect(level.solution.length).toBeLessThanOrEqual(level.par);
    });
  });
});

describe('goal checks', () => {
  const play = (state: RepoState, lines: string[]) =>
    lines.reduce((s, line) => execute(s, line).state, state);
  const level = (id: string) => levels.find((l) => l.id === id)!;

  it('accepts only a hash that names the right commit', () => {
    const l = level('1.4');
    const start = startState(l);
    const answer = (text: string) =>
      checkGoals(play(start, [`echo ${text} > answer.txt`]), l.goals)[0];
    const cheese = Object.values(start.git!.commits).find((c) => c.message === 'Add cheese')!;
    const egg = Object.values(start.git!.commits).find((c) => c.message === 'Add egg')!;
    expect(answer(cheese.hash)).toBe(true);
    expect(answer(cheese.hash.slice(0, 4).toUpperCase())).toBe(true);
    expect(answer(egg.hash.slice(0, 7))).toBe(false);
    expect(answer(cheese.hash.slice(0, 3))).toBe(false);
    expect(answer('Add cheese')).toBe(false);
  });

  it('tells a fast-forward from a merge commit', () => {
    const l = level('3.1');
    expect(checkGoals(play(startState(l), ['git merge --no-ff desserts']), l.goals)).toEqual([
      true,
      true,
      false,
    ]);
  });

  it('does not accept a conflict committed with its markers', () => {
    const l = level('3.3');
    const sloppy = play(startState(l), ['git merge rename', 'git commit -am "Merge"']);
    expect(checkGoals(sloppy, l.goals)).toEqual([false, true, true, true]);
  });

  it('does not count a staged cat change, or a deleted file, as undone', () => {
    const l5 = level('1.5');
    expect(checkGoals(play(startState(l5), ['git add .']), l5.goals)).toEqual([true, false]);
    const l6 = level('1.6');
    const deleted = play(startState(l6), [
      'rm passwords.txt',
      'git add passwords.txt',
      'git restore recipe.txt',
    ]);
    expect(checkGoals(deleted, l6.goals)).toEqual([true, false, true]);
  });

  it('checks branch goals against the repository', () => {
    const l23 = level('2.3');
    expect(checkGoals(play(startState(l23), ['git switch lunch']), l23.goals)).toEqual([false]);
    // A detached HEAD on the right commit is not the same as being on the branch.
    expect(checkGoals(play(startState(l23), ['git checkout dinner~1']), l23.goals)).toEqual([
      false,
    ]);

    const l24 = level('2.4');
    const fromMain = play(startState(l24), [
      'git switch -c classic',
      'echo x >> pizza.txt',
      'git commit -am x',
    ]);
    expect(checkGoals(fromMain, l24.goals)).toEqual([true, false, true]);
    const noNewCommit = play(startState(l24), ['git branch classic HEAD~1']);
    expect(checkGoals(noNewCommit, l24.goals)).toEqual([true, true, false]);

    const l25 = level('2.5');
    const safeOnly = play(startState(l25), [
      'git branch -d old-idea',
      'git branch -d bad-experiment',
    ]);
    expect(checkGoals(safeOnly, l25.goals)).toEqual([true, false, true]);
    const tooMuch = play(startState(l25), ['git branch -D old-idea bad-experiment wip']);
    expect(checkGoals(tooMuch, l25.goals)).toEqual([true, true, false]);
  });
});

describe('World 4 goal checks', () => {
  const run = (lines: string[], files: Record<string, string> = { 'a.txt': 'a\n' }) => {
    let state = createRepoState({ files });
    for (const line of lines) state = execute(state, line).state;
    return state;
  };
  const base = ['git init', 'git add .', 'git commit -m one'];

  it('counts commits between atLeast and atMost', () => {
    const goal = { type: 'commit-count', label: '', atLeast: 1, atMost: 1 } as const;
    expect(checkGoals(run(base), [goal])).toEqual([true]);
    expect(checkGoals(run([...base, 'git commit --allow-empty -m two']), [goal])).toEqual([false]);
  });

  it('checks file contents, absence and uncommitted changes', () => {
    const state = run([...base, 'echo b >> a.txt']);
    expect(
      checkGoals(state, [
        { type: 'file-contains', label: '', path: 'a.txt', text: 'b' },
        { type: 'file-absent', label: '', path: 'nope.txt' },
        { type: 'file-modified', label: '', path: 'a.txt' },
      ]),
    ).toEqual([true, true, true]);
    expect(checkGoals(run(base), [{ type: 'file-modified', label: '', path: 'a.txt' }])).toEqual([
      false,
    ]);
  });

  it('tells a straight history from one with a merge, and an empty stash', () => {
    const forked = [
      ...base,
      'git switch -c side',
      'echo s > s.txt',
      'git add s.txt',
      'git commit -m side',
      'git switch main',
      'echo m > m.txt',
      'git add m.txt',
      'git commit -m main',
    ];
    const linear = { type: 'linear-history', label: '', branch: 'main' } as const;
    expect(checkGoals(run(forked), [linear])).toEqual([true]);
    expect(checkGoals(run([...forked, 'git merge side']), [linear])).toEqual([false]);
    const stash = { type: 'stash-empty', label: '' } as const;
    expect(checkGoals(run([...base, 'echo b >> a.txt', 'git stash']), [stash])).toEqual([false]);
    expect(checkGoals(run(base), [stash])).toEqual([true]);
  });
});
