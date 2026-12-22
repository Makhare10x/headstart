import { describe, expect, it } from 'vitest';
import { insertHash, splitHashes } from '../src/index';

describe('hashes in terminal output', () => {
  it('finds short and full hashes and keeps the rest of the text', () => {
    const line = '9f19296 Add cheese';
    expect(splitHashes(line)).toEqual([{ hash: '9f19296' }, ' Add cheese']);
    const full = 'commit 4b78689f61a25ee2eae22d1cdb270a2d6269fb81 (HEAD -> main)';
    expect(splitHashes(full)).toEqual([
      'commit ',
      { hash: '4b78689f61a25ee2eae22d1cdb270a2d6269fb81' },
      ' (HEAD -> main)',
    ]);
    expect(
      splitHashes('[main (root-commit) 33f8484] one')
        .map((p) => (typeof p === 'string' ? p : p.hash))
        .join(''),
    ).toBe('[main (root-commit) 33f8484] one');
  });

  it('leaves words, short numbers and names with dashes alone', () => {
    expect(splitHashes('defaced decade 1234 file-9f19296a')).toEqual([
      'defaced decade 1234 file-9f19296a',
    ]);
    expect(splitHashes('Updating 9f19296..4b78689')).toEqual([
      'Updating ',
      { hash: '9f19296' },
      '..',
      { hash: '4b78689' },
    ]);
  });

  it('adds a tapped hash to the end of the line, with a space when needed', () => {
    expect(insertHash('', '9f19296')).toBe('9f19296');
    expect(insertHash('echo ', '9f19296')).toBe('echo 9f19296');
    expect(insertHash('git checkout', '9f19296')).toBe('git checkout 9f19296');
  });
});
