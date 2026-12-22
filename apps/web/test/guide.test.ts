import { describe, expect, it } from 'vitest';
import { guideStep, nextGuided } from '../lib/guide';

describe('guided levels', () => {
  const solution = ['git add notes.txt', 'git commit -m "Add notes"'];

  it('moves on as each command is typed, in order', () => {
    expect(nextGuided(solution, [])).toBe('git add notes.txt');
    expect(nextGuided(solution, ['git add  notes.txt '])).toBe('git commit -m "Add notes"');
    expect(nextGuided(solution, ['git add notes.txt', 'git commit -m "Add notes"'])).toBeNull();
  });

  it('ignores other commands and commands typed out of order', () => {
    expect(guideStep(solution, ['git status', 'git commit -m "Add notes"'])).toBe(0);
    expect(guideStep(solution, ['git status', 'git add notes.txt', 'ls'])).toBe(1);
  });
});
