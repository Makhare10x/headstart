import { describe, expect, it } from 'vitest';
import { createRepoState } from '../src/index';
import { renameLabel, similarity } from '../src/renames';
import { gitText, runAll } from './helpers';

const committed = () =>
  runAll(
    ['git init', 'git add .', 'git commit -m "First"'],
    createRepoState({
      files: {
        'a.txt': 'a\n',
        'b.txt': 'b\n',
        'r.txt': 'line1\nline2\nline3\n',
        'src/c.js': 'c\n',
        'src/d.js': 'd\n',
        'y.txt': 'yy\n',
        'z.txt': 'z\n',
      },
    }),
  ).state;

/** The mix of changes probed against real Git 2.54. */
const mixed = () =>
  runAll(
    [
      'git mv z.txt a0.txt',
      'echo m >> b.txt',
      'git add b.txt',
      'git mv src lib',
      'git mv y.txt lib/y.txt',
      'echo e > e.txt',
      'git add e.txt',
      'git rm -q a.txt',
    ],
    committed(),
  ).state;

describe('rename detection', () => {
  it('scores similarity like Git', () => {
    expect(similarity('line1\nline2\nline3\n', 'line1\nline2\nline3\nmore\n')).toBe(78);
    expect(similarity('a\n', 'a\n')).toBe(100);
    expect(similarity('a\n', 'b\n')).toBe(0);
    expect(similarity('x\n', 'x\nlots more text here\n')).toBe(0);
  });

  it('shortens shared folders in rename labels', () => {
    expect(renameLabel('z.txt', 'a0.txt')).toBe('z.txt => a0.txt');
    expect(renameLabel('src/c.js', 'lib/c.js')).toBe('{src => lib}/c.js');
    expect(renameLabel('y.txt', 'lib/y.txt')).toBe('y.txt => lib/y.txt');
    expect(renameLabel('src/a.js', 'src/b.js')).toBe('src/{a.js => b.js}');
    expect(renameLabel('a/b/c.txt', 'a/x/c.txt')).toBe('a/{b => x}/c.txt');
  });

  it('shows renames in git status, sorted by the new path', () => {
    const state = mixed();
    expect(gitText(runAll(['git status'], state))).toBe(
      [
        'On branch main',
        'Changes to be committed:',
        '  (use "git restore --staged <file>..." to unstage)',
        '\tdeleted:    a.txt',
        '\trenamed:    z.txt -> a0.txt',
        '\tmodified:   b.txt',
        '\tnew file:   e.txt',
        '\trenamed:    src/c.js -> lib/c.js',
        '\trenamed:    src/d.js -> lib/d.js',
        '\trenamed:    y.txt -> lib/y.txt',
      ].join('\n'),
    );
    expect(gitText(runAll(['git status -s'], state))).toBe(
      [
        'D  a.txt',
        'R  z.txt -> a0.txt',
        'M  b.txt',
        'A  e.txt',
        'R  src/c.js -> lib/c.js',
        'R  src/d.js -> lib/d.js',
        'R  y.txt -> lib/y.txt',
      ].join('\n'),
    );
  });

  it('prints renames in the commit summary', () => {
    const r = runAll(['git commit -m x'], mixed());
    expect(gitText(r).split('\n').slice(1).join('\n')).toBe(
      [
        ' 7 files changed, 2 insertions(+), 1 deletion(-)',
        ' delete mode 100644 a.txt',
        ' rename z.txt => a0.txt (100%)',
        ' create mode 100644 e.txt',
        ' rename {src => lib}/c.js (100%)',
        ' rename {src => lib}/d.js (100%)',
        ' rename y.txt => lib/y.txt (100%)',
      ].join('\n'),
    );
  });

  it('pairs a moved and edited file when it is similar enough', () => {
    const state = runAll(
      ['git mv r.txt s.txt', 'git mv a.txt q.txt', 'echo more >> s.txt', 'git add s.txt'],
      committed(),
    ).state;
    expect(gitText(runAll(['git status -s'], state))).toBe('R  a.txt -> q.txt\nR  r.txt -> s.txt');
    expect(gitText(runAll(['git diff --staged'], state))).toBe(
      [
        'diff --git a/a.txt b/q.txt',
        'similarity index 100%',
        'rename from a.txt',
        'rename to q.txt',
        'diff --git a/r.txt b/s.txt',
        'similarity index 78%',
        'rename from r.txt',
        'rename to s.txt',
        'index 83db48f..fa2072c 100644',
        '--- a/r.txt',
        '+++ b/s.txt',
        '@@ -1,3 +1,4 @@',
        ' line1',
        ' line2',
        ' line3',
        '+more',
      ].join('\n'),
    );
    const commit = runAll(['git commit -m mv'], state);
    expect(gitText(commit).split('\n').slice(1).join('\n')).toBe(
      [
        ' 2 files changed, 1 insertion(+)',
        ' rename a.txt => q.txt (100%)',
        ' rename r.txt => s.txt (78%)',
      ].join('\n'),
    );
  });

  it('marks an unstaged edit on a renamed file with RM', () => {
    const r = runAll(['git mv a.txt w.txt', 'echo x >> w.txt', 'git status -s'], committed());
    expect(gitText(r)).toBe('RM a.txt -> w.txt');
  });

  it('pairs empty files only when both are empty', () => {
    const state = runAll(
      ['touch e1 e2', 'git add .', 'git commit -m empty', 'git mv e1 x1', 'git mv e2 x2'],
      committed(),
    ).state;
    expect(gitText(runAll(['git status -s'], state))).toBe('R  e1 -> x1\nR  e2 -> x2');
    const full = runAll(
      ['git rm -q a.txt', 'touch e9', 'git add e9', 'git status -s'],
      committed(),
    );
    expect(gitText(full)).toBe('D  a.txt\nA  e9');
  });
});
