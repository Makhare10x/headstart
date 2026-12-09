import { createRepoState, execute, type RepoState } from '@headstart/engine';
import { describe, expect, it } from 'vitest';
import {
  checkGoals,
  findMistake,
  type Level,
  levelSchema,
  levels,
  localizeLevel,
} from '../src/index';

function startState(level: Level): RepoState {
  let state = createRepoState({ files: level.start.files });
  for (const line of level.start.setup) {
    const result = execute(state, line);
    if (result.exitCode !== 0) throw new Error(`Level ${level.id} setup failed at "${line}"`);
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
        expect(after.exitCode, `"${mistake.example}" failed`).toBe(0);
        const now = checkGoals(after.state, level.goals);
        expect(findMistake(level.mistakes, atStart, now)).toBe(mistake);
      }
    });

    it('is solved by its solution within par', () => {
      let state = startState(level);
      for (const line of level.solution) {
        const result = execute(state, line);
        expect(result.exitCode, `"${line}" failed`).toBe(0);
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
