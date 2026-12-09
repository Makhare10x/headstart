import { describe, expect, it } from 'vitest';
import { buildCommit } from '../src/core';
import { execute, type RepoState, shortHash } from '../src/index';
import { runAll } from './helpers';

/** main: a - b - m1, feature: b - f1 - f2 */
const forked = (): RepoState =>
  runAll([
    'git init',
    'echo a > a.txt',
    'git add .',
    'git commit -m a',
    'echo b > b.txt',
    'git add .',
    'git commit -m b',
    'git switch -c feature',
    'echo f1 > f.txt',
    'git add .',
    'git commit -m f1',
    'echo f2 >> f.txt',
    'git commit -am f2',
    'git switch main',
    'echo m > m.txt',
    'git add .',
    'git commit -m m1',
  ]).state;

const short = (state: RepoState, message: string) =>
  shortHash(Object.values(state.git!.commits).find((c) => c.message === message)!.hash);

/** Adds a merge of `feature` into `main` without a merge command (HEADstart has none yet). */
function withMerge(state: RepoState): RepoState {
  const repo = state.git!;
  const main = repo.commits[repo.branches.main!]!;
  const merge = buildCommit({
    files: main.files,
    parents: [main.hash, repo.branches.feature!],
    message: "Merge branch 'feature'",
    author: state.user,
    authoredAt: state.clock,
    committedAt: state.clock,
  });
  return {
    ...state,
    clock: state.clock + 60,
    git: {
      ...repo,
      commits: { ...repo.commits, [merge.hash]: merge },
      branches: { ...repo.branches, main: merge.hash },
    },
  };
}

const lines = (state: RepoState, command: string) =>
  execute(state, command).output.map((l) => l.text);

describe('git log --graph', () => {
  it('draws branches that split, like real Git', () => {
    const state = forked();
    const h = (m: string) => short(state, m);
    expect(lines(state, 'git log --graph --oneline --all')).toEqual([
      `* ${h('m1')} (HEAD -> main) m1`,
      `| * ${h('f2')} (feature) f2`,
      `| * ${h('f1')} f1`,
      '|/  ',
      `* ${h('b')} b`,
      `* ${h('a')} a`,
    ]);
  });

  it('shows only the current branch without --all', () => {
    const state = forked();
    expect(lines(state, 'git log --graph --oneline')).toHaveLength(3);
  });

  it('draws a merge and its two parents', () => {
    const state = withMerge(forked());
    const h = (m: string) => short(state, m);
    expect(lines(state, 'git log --graph --oneline')).toEqual([
      `*   ${h("Merge branch 'feature'")} (HEAD -> main) Merge branch 'feature'`,
      '|\\  ',
      `| * ${h('f2')} (feature) f2`,
      `| * ${h('f1')} f1`,
      `* | ${h('m1')} m1`,
      '|/  ',
      `* ${h('b')} b`,
      `* ${h('a')} a`,
    ]);
  });

  it('keeps graph lines in the long format and shows Merge: for merges', () => {
    const state = withMerge(forked());
    const out = lines(state, 'git log --graph');
    expect(out[0]).toMatch(/^\* {3}commit [0-9a-f]{40} \(HEAD -> main\)$/);
    expect(out[1]).toBe(`|\\  Merge: ${short(state, 'm1')} ${short(state, 'f2')}`);
    expect(out[2]).toMatch(/^\| \| Author: /);
    expect(out.at(-1)).toBe('      a');
  });

  it('colours lines of history and leaves the commit star plain', () => {
    const r = execute(forked(), 'git log --graph --oneline --all');
    expect(r.output[1]!.spans![0]).toEqual({ text: '|', color: 'red' });
    expect(r.output[1]!.spans![1]).toEqual({ text: ' * ' });
    expect(r.output[3]!.spans).toEqual([
      { text: '|', color: 'red' },
      // A joining line takes the colour of the line it joins, as in Git.
      { text: '/', color: 'red' },
      { text: '  ' },
    ]);
    for (const line of r.output) {
      if (line.spans) expect(line.text).toBe(line.spans.map((s) => s.text).join(''));
    }
  });

  it('shows where a detached HEAD is', () => {
    const state = runAll(['git checkout HEAD~1'], forked()).state;
    expect(lines(state, 'git log --graph --oneline --all')[4]).toBe(
      `* ${short(state, 'b')} (HEAD) b`,
    );
  });
});
