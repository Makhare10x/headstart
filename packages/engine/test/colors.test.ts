import { describe, expect, it } from 'vitest';
import { createRepoState, type ExecResult } from '../src/index';
import { runAll } from './helpers';

/** The coloured pieces of each line, as `color:text`. */
const colored = (r: ExecResult) =>
  r.output.flatMap((l) =>
    (l.spans ?? []).filter((s) => s.color).map((s) => `${s.color}:${s.text}`),
  );

const base = () =>
  runAll(['git init', 'echo 1 > a', 'git add a', 'git commit -m one'], createRepoState());

describe('git colours', () => {
  it('colours git status like Git: staged green, the rest red', () => {
    const r = runAll(
      ['echo 2 > a', 'echo n > new', 'git add a', 'echo 3 >> a', 'git status'],
      base().state,
    );
    expect(colored(r)).toEqual(['green:modified:   a', 'red:modified:   a', 'red:new']);
    for (const line of r.output) {
      if (line.spans) expect(line.spans.map((s) => s.text).join('')).toBe(line.text);
    }
  });

  it('colours the short status letters', () => {
    const r = runAll(['echo 2 > a', 'git add a', 'echo n > new', 'git status -s'], base().state);
    expect(colored(r)).toEqual(['green:M', 'red: ', 'red:??']);
  });

  it('colours log hashes and decorations', () => {
    const r = runAll(['git branch feature', 'git log --oneline'], base().state);
    expect(colored(r)).toEqual([
      `yellow:${r.output[0]!.text.slice(0, 7)}`,
      'yellow: (',
      'cyan:HEAD -> ',
      'green:main',
      'yellow:, ',
      'green:feature',
      'yellow:)',
    ]);
  });

  it('shows the current branch in green', () => {
    const r = runAll(['git branch feature', 'git branch'], base().state);
    expect(colored(r)).toEqual(['green:* main']);
  });
});
