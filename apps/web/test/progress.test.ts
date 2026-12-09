import { createRepoState } from '@headstart/engine';
import { describe, expect, it } from 'vitest';
import {
  currentLevel,
  EMPTY_PROGRESS,
  isUnlocked,
  MAX_SAVED_ENTRIES,
  parseProgress,
  parseSession,
  recordResult,
  SESSION_VERSION,
  serializeSession,
  starsFor,
  totalStars,
} from '../lib/progress';

const IDS = ['1.1', '1.2', '1.3', '2.1'];

describe('stars', () => {
  it('gives one star for solving, one for par and one for no hints', () => {
    expect(starsFor(2, 2, 0)).toBe(3);
    expect(starsFor(3, 2, 0)).toBe(2);
    expect(starsFor(2, 2, 1)).toBe(2);
    expect(starsFor(9, 2, 3)).toBe(1);
  });
});

describe('recordResult', () => {
  it('keeps the most stars and the fewest commands', () => {
    let p = recordResult(EMPTY_PROGRESS, '1.1', { stars: 2, best: 4 });
    p = recordResult(p, '1.1', { stars: 1, best: 3 });
    expect(p.levels['1.1']).toEqual({ stars: 2, best: 3 });
    p = recordResult(p, '1.1', { stars: 3, best: 5 });
    expect(p.levels['1.1']).toEqual({ stars: 3, best: 3 });
  });

  it('returns the same object when nothing improves', () => {
    const p = recordResult(EMPTY_PROGRESS, '1.1', { stars: 3, best: 1 });
    expect(recordResult(p, '1.1', { stars: 2, best: 4 })).toBe(p);
  });
});

describe('unlocking', () => {
  it('opens the first level, then each level after the one before is done', () => {
    expect(isUnlocked(EMPTY_PROGRESS, IDS, '1.1')).toBe(true);
    expect(isUnlocked(EMPTY_PROGRESS, IDS, '1.2')).toBe(false);
    const p = recordResult(EMPTY_PROGRESS, '1.1', { stars: 1, best: 3 });
    expect(isUnlocked(p, IDS, '1.2')).toBe(true);
    expect(isUnlocked(p, IDS, '1.3')).toBe(false);
    expect(isUnlocked(p, IDS, '9.9')).toBe(false);
  });

  it('points at the first level not done, or the last one when all are done', () => {
    expect(currentLevel(EMPTY_PROGRESS, IDS)).toBe('1.1');
    let p = recordResult(EMPTY_PROGRESS, '1.1', { stars: 1, best: 3 });
    expect(currentLevel(p, IDS)).toBe('1.2');
    for (const id of IDS) p = recordResult(p, id, { stars: 3, best: 1 });
    expect(currentLevel(p, IDS)).toBe('2.1');
    expect(totalStars(p, IDS)).toBe(12);
  });
});

describe('saved data', () => {
  it('ignores broken or foreign progress', () => {
    expect(parseProgress(null)).toEqual(EMPTY_PROGRESS);
    expect(parseProgress('not json')).toEqual(EMPTY_PROGRESS);
    expect(
      parseProgress('{"levels":{"1.1":{"stars":7,"best":1},"1.2":{"stars":2,"best":3}}}'),
    ).toEqual({ levels: { '1.2': { stars: 2, best: 3 } } });
  });

  it('round-trips a session and trims old terminal lines', () => {
    const entries = Array.from({ length: MAX_SAVED_ENTRIES + 5 }, (_, id) => ({
      id,
      command: 'ls',
      output: [],
    }));
    const raw = serializeSession({
      repo: createRepoState(),
      entries,
      commandCount: 3,
      hintsShown: 1,
    });
    const session = parseSession(raw);
    expect(session?.v).toBe(SESSION_VERSION);
    expect(session?.entries).toHaveLength(MAX_SAVED_ENTRIES);
    expect(session?.entries[0]?.id).toBe(5);
    expect(session?.commandCount).toBe(3);
  });

  it('drops sessions from another version', () => {
    expect(parseSession(JSON.stringify({ v: 0, repo: {}, entries: [] }))).toBeUndefined();
    expect(parseSession('{')).toBeUndefined();
  });
});
