import { createRepoState, execute, type RepoState } from '@headstart/engine';
import { describe, expect, it } from 'vitest';
import { checkGoals, type Level, levelSchema, levels, localizeLevel } from '../src/index';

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
