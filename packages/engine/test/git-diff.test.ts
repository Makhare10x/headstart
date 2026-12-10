import { describe, expect, it } from 'vitest';
import { buildHunks } from '../src/diff';
import { createRepoState, execute, hashBlob, shortHash } from '../src/index';
import { gitText, runAll, tips } from './helpers';

const recipe = 'Khachapuri\n- cheese\n- dough\n';
const committed = () =>
  runAll(
    ['git init', 'git add .', 'git commit -m "Add recipe"'],
    createRepoState({ files: { 'recipe.txt': recipe, 'notes.txt': 'buy cheese\n' } }),
  ).state;

describe('git diff', () => {
  it('shows unstaged changes like real Git', () => {
    const r = runAll(['echo "- egg" >> recipe.txt', 'git diff'], committed());
    const after = `${recipe}- egg\n`;
    expect(gitText(r)).toBe(
      [
        'diff --git a/recipe.txt b/recipe.txt',
        `index ${shortHash(hashBlob(recipe))}..${shortHash(hashBlob(after))} 100644`,
        '--- a/recipe.txt',
        '+++ b/recipe.txt',
        '@@ -1,3 +1,4 @@',
        ' Khachapuri',
        ' - cheese',
        ' - dough',
        '+- egg',
      ].join('\n'),
    );
    expect(r.events).toEqual([{ type: 'diff-shown', paths: ['recipe.txt'] }]);
  });

  it('colours headers bold, ranges cyan, removed lines red and added lines green', () => {
    const r = runAll(['echo "Lobiani" > recipe.txt', 'git diff'], committed());
    const spans = r.output.map((l) => l.spans);
    expect(spans[0]).toEqual([{ text: 'diff --git a/recipe.txt b/recipe.txt', bold: true }]);
    expect(spans[4]).toEqual([{ text: '@@ -1,3 +1 @@', color: 'cyan' }]);
    expect(spans[5]).toEqual([{ text: '-Khachapuri', color: 'red' }]);
    expect(spans[8]).toEqual([{ text: '+Lobiani', color: 'green' }]);
    for (const line of r.output) {
      if (line.spans) expect(line.text).toBe(line.spans.map((s) => s.text).join(''));
    }
  });

  it('shows only what is not staged yet, and staged changes with --staged', () => {
    const state = runAll(['echo new > new.txt', 'git add new.txt'], committed()).state;
    const plain = execute(state, 'git diff');
    expect(gitText(plain)).toBe('');
    expect(tips(plain)[0]).toMatch(/git diff --staged/);

    for (const flag of ['--staged', '--cached']) {
      expect(gitText(execute(state, `git diff ${flag}`))).toBe(
        [
          'diff --git a/new.txt b/new.txt',
          'new file mode 100644',
          `index 0000000..${shortHash(hashBlob('new\n'))}`,
          '--- /dev/null',
          '+++ b/new.txt',
          '@@ -0,0 +1 @@',
          '+new',
        ].join('\n'),
      );
    }
  });

  it('compares the last commit with the working directory with HEAD', () => {
    const state = runAll(
      ['echo a >> notes.txt', 'git add notes.txt', 'echo b >> notes.txt'],
      committed(),
    ).state;
    expect(gitText(execute(state, 'git diff'))).toMatch(/@@ -1,2 \+1,3 @@\n buy cheese\n a\n\+b$/);
    expect(gitText(execute(state, 'git diff --staged'))).toMatch(/\n buy cheese\n\+a$/);
    expect(gitText(execute(state, 'git diff HEAD'))).toMatch(/\n buy cheese\n\+a\n\+b$/);
  });

  it('shows deleted files', () => {
    const r = runAll(['rm notes.txt', 'git diff'], committed());
    expect(gitText(r)).toBe(
      [
        'diff --git a/notes.txt b/notes.txt',
        'deleted file mode 100644',
        `index ${shortHash(hashBlob('buy cheese\n'))}..0000000`,
        '--- a/notes.txt',
        '+++ /dev/null',
        '@@ -1 +0,0 @@',
        '-buy cheese',
      ].join('\n'),
    );
  });

  it('shows a new empty file without a hunk', () => {
    const r = runAll(['touch empty.txt', 'git add empty.txt', 'git diff --staged'], committed());
    expect(gitText(r)).toBe(
      ['diff --git a/empty.txt b/empty.txt', 'new file mode 100644', 'index 0000000..e69de29'].join(
        '\n',
      ),
    );
  });

  it('limits the output to the given files', () => {
    const state = runAll(['echo x >> notes.txt', 'echo y >> recipe.txt'], committed()).state;
    const r = execute(state, 'git diff notes.txt');
    expect(gitText(r)).toMatch(/^diff --git a\/notes.txt b\/notes.txt/);
    expect(gitText(r)).not.toMatch(/recipe/);
    expect(r.events).toEqual([{ type: 'diff-shown', paths: ['notes.txt'] }]);
    expect(gitText(execute(state, 'git diff -- missing.txt'))).toBe('');
  });

  it('ignores untracked files and explains why', () => {
    const r = runAll(['echo hi > new.txt', 'git diff'], committed());
    expect(gitText(r)).toBe('');
    expect(tips(r)[0]).toMatch(/only compares files Git already tracks/);
  });

  it('compares the staging area with an empty tree before the first commit', () => {
    const r = runAll(
      ['git init', 'git add a.txt', 'git diff --staged'],
      createRepoState({ files: { 'a.txt': 'a\n' } }),
    );
    expect(gitText(r)).toMatch(/^diff --git a\/a.txt b\/a.txt\nnew file mode 100644/);
  });

  it('compares two commits or branches', () => {
    const state = runAll(
      ['git switch -c idea', 'echo "- egg" >> recipe.txt', 'git commit -am "Add egg"'],
      committed(),
    ).state;
    expect(gitText(execute(state, 'git diff main idea'))).toMatch(/\+- egg$/);
    expect(gitText(execute(state, 'git diff idea main'))).toMatch(/-- egg$/);
  });

  it('rejects unknown names and options like Git', () => {
    const r = execute(committed(), 'git diff nope');
    expect(r.exitCode).toBe(128);
    expect(gitText(r)).toMatch(/^fatal: ambiguous argument 'nope': unknown revision/);
    expect(execute(committed(), 'git diff --word-diff').exitCode).toBe(129);
  });

  it('does not change the repository', () => {
    const state = runAll(['echo x >> notes.txt'], committed()).state;
    expect(execute(state, 'git diff').state).toEqual(state);
  });
});

describe('buildHunks', () => {
  const lines = (n: number, from = 1) =>
    Array.from({ length: n }, (_, i) => `  line ${i + from}\n`).join('');

  it('splits far-apart changes into hunks and joins close ones', () => {
    const before = lines(20);
    const far = before.replace('  line 2\n', 'two\n').replace('  line 18\n', 'eighteen\n');
    expect(buildHunks(before, far).map((h) => h.range)).toEqual([
      '@@ -1,5 +1,5 @@',
      '@@ -15,6 +15,6 @@',
    ]);
    const close = before.replace('  line 2\n', 'two\n').replace('  line 9\n', 'nine\n');
    expect(buildHunks(before, close).map((h) => h.range)).toEqual(['@@ -1,12 +1,12 @@']);
  });

  it('names the nearest heading above a hunk, like Git', () => {
    const before = `Shopping\n${lines(8)}`;
    const [hunk] = buildHunks(before, before.replace('  line 7\n', 'seven\n'));
    expect(hunk!.range).toBe('@@ -5,5 +5,5 @@');
    expect(hunk!.context).toBe('Shopping');
  });

  it('marks a missing newline at the end', () => {
    const [hunk] = buildHunks('one\ntwo', 'one\ntwo\n');
    expect(hunk!.ops).toEqual([
      { kind: ' ', line: 'one\n' },
      { kind: '-', line: 'two' },
      { kind: '+', line: 'two\n' },
    ]);
  });
});
