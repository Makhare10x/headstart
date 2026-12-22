import { describe, expect, it } from 'vitest';
import { createRepoState, execute, getStatus, headCommit, shortHash } from '../src/index';
import { gitText, runAll, text, tips } from './helpers';

const withFiles = () => createRepoState({ files: { 'a.txt': 'hi\n', 'src/app.js': 'x\n' } });

describe('git init', () => {
  it('creates an empty repository on main', () => {
    const r = execute(createRepoState(), 'git init');
    expect(r.exitCode).toBe(0);
    expect(text(r)).toBe('Initialized empty Git repository in /home/learner/project/.git/');
    expect(r.state.git?.head).toEqual({ kind: 'branch', name: 'main' });
    expect(r.events).toEqual([{ type: 'repo-initialized', branch: 'main', reinitialized: false }]);
  });

  it('is safe to run twice', () => {
    const first = runAll(['git init', 'echo hi > a.txt', 'git add a.txt']);
    const again = execute(first.state, 'git init');
    expect(gitText(again)).toBe(
      'Reinitialized existing Git repository in /home/learner/project/.git/',
    );
    expect(again.state.git?.index).toEqual(first.state.git?.index);
  });

  it('accepts another first branch name', () => {
    expect(execute(createRepoState(), 'git init -b trunk').state.git?.head).toEqual({
      kind: 'branch',
      name: 'trunk',
    });
  });

  it('other git commands need a repository first', () => {
    const r = execute(createRepoState(), 'git status');
    expect(r.exitCode).toBe(128);
    expect(gitText(r)).toBe('fatal: not a git repository (or any of the parent directories): .git');
    expect(tips(r)[0]).toMatch(/git init/);
  });
});

describe('git status', () => {
  it('matches real Git in an empty repository', () => {
    const r = runAll(['git init', 'git status'], createRepoState());
    expect(text(r)).toBe(
      [
        'On branch main',
        '',
        'No commits yet',
        '',
        'nothing to commit (create/copy files and use "git add" to track)',
      ].join('\n'),
    );
  });

  it('collapses untracked folders like real Git', () => {
    const r = runAll(['git init', 'git status'], withFiles());
    expect(text(r)).toBe(
      [
        'On branch main',
        '',
        'No commits yet',
        '',
        'Untracked files:',
        '  (use "git add <file>..." to include in what will be committed)',
        '\ta.txt',
        '\tsrc/',
        '',
        'nothing added to commit but untracked files present (use "git add" to track)',
      ].join('\n'),
    );
  });

  it('shows staged files before the first commit', () => {
    const r = runAll(['git init', 'git add a.txt', 'git status'], withFiles());
    expect(text(r)).toBe(
      [
        'On branch main',
        '',
        'No commits yet',
        '',
        'Changes to be committed:',
        '  (use "git rm --cached <file>..." to unstage)',
        '\tnew file:   a.txt',
        '',
        'Untracked files:',
        '  (use "git add <file>..." to include in what will be committed)',
        '\tsrc/',
      ].join('\n'),
    );
  });

  it('shows unstaged changes after a commit', () => {
    const r = runAll(
      [
        'git init',
        'git add a.txt',
        'git commit -m "First"',
        'echo more >> a.txt',
        'touch b',
        'git status',
      ],
      createRepoState({ files: { 'a.txt': 'hi\n' } }),
    );
    expect(text(r)).toBe(
      [
        'On branch main',
        'Changes not staged for commit:',
        '  (use "git add <file>..." to update what will be committed)',
        '  (use "git restore <file>..." to discard changes in working directory)',
        '\tmodified:   a.txt',
        '',
        'Untracked files:',
        '  (use "git add <file>..." to include in what will be committed)',
        '\tb',
        '',
        'no changes added to commit (use "git add" and/or "git commit -a")',
      ].join('\n'),
    );
  });

  it('says the tree is clean after committing everything', () => {
    const r = runAll(['git init', 'git add .', 'git commit -m "All"', 'git status'], withFiles());
    expect(text(r)).toBe('On branch main\nnothing to commit, working tree clean');
  });

  it('mentions git add/rm when a tracked file was deleted', () => {
    const r = runAll(
      ['git init', 'git add .', 'git commit -m "All"', 'rm a.txt', 'git status'],
      withFiles(),
    );
    expect(text(r)).toContain('(use "git add/rm <file>..." to update what will be committed)');
    expect(text(r)).toContain('\tdeleted:    a.txt');
  });

  it('has a short format', () => {
    const r = runAll(
      [
        'git init',
        'git add .',
        'git commit -m "All"',
        'echo y > a.txt',
        'git add a.txt',
        'echo z > a.txt',
        'echo n > new.txt',
        'rm src/app.js',
        'git status -s',
      ],
      withFiles(),
    );
    expect(text(r)).toBe(['MM a.txt', ' D src/app.js', '?? new.txt'].join('\n'));
  });
});

describe('git add', () => {
  it('stages one file and leaves others alone', () => {
    const r = runAll(['git init', 'git add a.txt'], withFiles());
    expect(Object.keys(r.state.git!.index)).toEqual(['a.txt']);
    expect(r.events).toEqual([{ type: 'file-staged', path: 'a.txt', change: 'added' }]);
  });

  it('stages everything with . and folders by name', () => {
    expect(
      Object.keys(runAll(['git init', 'git add .'], withFiles()).state.git!.index).sort(),
    ).toEqual(['a.txt', 'src/app.js']);
    expect(Object.keys(runAll(['git init', 'git add src'], withFiles()).state.git!.index)).toEqual([
      'src/app.js',
    ]);
    expect(
      Object.keys(runAll(['git init', 'git add ./src/'], withFiles()).state.git!.index),
    ).toEqual(['src/app.js']);
  });

  it('stages deletions of tracked files', () => {
    const r = runAll(
      ['git init', 'git add .', 'git commit -m "All"', 'rm a.txt', 'git add a.txt'],
      withFiles(),
    );
    expect(r.state.git!.index['a.txt']).toBeUndefined();
    expect(r.events).toEqual([{ type: 'file-staged', path: 'a.txt', change: 'deleted' }]);
  });

  it('reports a file that does not exist and stages nothing', () => {
    const state = execute(withFiles(), 'git init').state;
    const r = execute(state, 'git add a.txt nope.txt');
    expect(r.exitCode).toBe(128);
    expect(gitText(r)).toBe("fatal: pathspec 'nope.txt' did not match any files");
    expect(r.state.git!.index).toEqual({});
  });

  it('nudges learners who forget the file name', () => {
    const r = runAll(['git init', 'git add'], withFiles());
    expect(gitText(r)).toBe(
      "Nothing specified, nothing added.\nhint: Maybe you wanted to say 'git add .'?",
    );
  });

  it('does nothing for an unchanged file', () => {
    const r = runAll(['git init', 'git add a.txt', 'git add a.txt'], withFiles());
    expect(r.events).toEqual([]);
  });
});

describe('git commit', () => {
  it('makes a root commit and moves main', () => {
    const r = runAll(['git init', 'git add a.txt', 'git commit -m "First commit"'], withFiles());
    const commit = headCommit(r.state.git!)!;
    expect(gitText(r)).toBe(
      [
        `[main (root-commit) ${shortHash(commit.hash)}] First commit`,
        ' 1 file changed, 1 insertion(+)',
        ' create mode 100644 a.txt',
      ].join('\n'),
    );
    expect(commit.parents).toEqual([]);
    expect(commit.files).toEqual(r.state.git!.index);
    expect(r.state.git!.branches.main).toBe(commit.hash);
    expect(r.events).toEqual([
      {
        type: 'commit-created',
        hash: commit.hash,
        parents: [],
        message: 'First commit',
        changes: [{ path: 'a.txt', change: 'added' }],
      },
      { type: 'ref-moved', ref: 'refs/heads/main', from: null, to: commit.hash },
    ]);
  });

  it('counts insertions and deletions like Git', () => {
    const start = createRepoState({ files: { 'a.txt': 'one\ntwo\nthree\n' } });
    const r = runAll(
      [
        'git init',
        'git add .',
        'git commit -m "First"',
        'echo one > a.txt',
        'echo 2 >> a.txt',
        'touch b',
        'git add .',
        'git commit -m "Second"',
      ],
      start,
    );
    expect(gitText(r).split('\n').slice(1)).toEqual([
      ' 2 files changed, 1 insertion(+), 2 deletions(-)',
      ' create mode 100644 b',
    ]);
    const empty = runAll(['git init', 'touch e', 'git add e', 'git commit -m "Empty file"']);
    expect(gitText(empty).split('\n')[1]).toBe(' 1 file changed, 0 insertions(+), 0 deletions(-)');
  });

  it('links each commit to its parent', () => {
    const r = runAll(
      ['git init', 'git add .', 'git commit -m "One"', 'echo 2 > a.txt', 'git commit -am "Two"'],
      withFiles(),
    );
    const repo = r.state.git!;
    const two = headCommit(repo)!;
    const one = repo.commits[two.parents[0]!]!;
    expect(one.message).toBe('One');
    expect(one.parents).toEqual([]);
  });

  it('-a stages tracked changes but not new files', () => {
    const r = runAll(
      [
        'git init',
        'git add a.txt',
        'git commit -m "One"',
        'echo changed > a.txt',
        'git commit -a -m "Two"',
      ],
      withFiles(),
    );
    expect(headCommit(r.state.git!)!.files['src/app.js']).toBeUndefined();
    expect(r.state.worktree['a.txt']).toBe('changed\n');
    expect(getStatus(r.state)!.untracked).toEqual(['src/app.js']);
    expect(r.events[0]).toEqual({ type: 'file-staged', path: 'a.txt', change: 'modified' });
  });

  it('accepts -m"text", --message and several -m paragraphs', () => {
    const base = ['git init', 'git add .'];
    expect(
      headCommit(runAll([...base, 'git commit -m"Glued"'], withFiles()).state.git!)!.message,
    ).toBe('Glued');
    expect(
      headCommit(runAll([...base, 'git commit --message="Long"'], withFiles()).state.git!)!.message,
    ).toBe('Long');
    expect(
      headCommit(runAll([...base, 'git commit -m Title -m Body'], withFiles()).state.git!)!.message,
    ).toBe('Title\n\nBody');
  });

  it('refuses when nothing is staged, and prints the status like Git', () => {
    const state = runAll(['git init'], withFiles()).state;
    const r = execute(state, 'git commit -m "Nothing"');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toContain('nothing added to commit but untracked files present');
    expect(r.state).toEqual(state);

    const clean = runAll(['git init', 'git add .', 'git commit -m "All"'], withFiles()).state;
    const again = execute(clean, 'git commit -m "Again"');
    expect(again.exitCode).toBe(1);
    expect(gitText(again)).toBe('On branch main\nnothing to commit, working tree clean');
  });

  it('explains that a message is needed', () => {
    const state = runAll(['git init', 'git add .'], withFiles()).state;
    const r = execute(state, 'git commit');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toBe('Aborting commit due to empty commit message.');
    expect(tips(r)[0]).toMatch(/-m/);
    expect(execute(state, 'git commit -m "   "').exitCode).toBe(1);
  });

  it('helps when the message is not quoted', () => {
    const state = runAll(['git init', 'git add .'], withFiles()).state;
    const r = execute(state, 'git commit -m Fix the title');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toBe("error: pathspec 'the' did not match any file(s) known to git");
    expect(tips(r)[0]).toMatch(/quotes/);
  });

  it('--allow-empty makes a commit with no changes', () => {
    const r = runAll(['git init', 'git commit --allow-empty -m "Start"'], withFiles());
    expect(headCommit(r.state.git!)!.files).toEqual({});
    expect(gitText(r).split('\n')[1]).toBe(' 0 files changed');
  });

  it('--amend replaces the last commit', () => {
    const before = runAll(['git init', 'git add a.txt', 'git commit -m "Frist"'], withFiles());
    const old = headCommit(before.state.git!)!;
    const r = runAll(['git add src', 'git commit --amend -m "First"'], before.state);
    const amended = headCommit(r.state.git!)!;
    expect(amended.hash).not.toBe(old.hash);
    expect(amended.parents).toEqual([]);
    expect(amended.message).toBe('First');
    expect(Object.keys(amended.files).sort()).toEqual(['a.txt', 'src/app.js']);
    expect(amended.authoredAt).toBe(old.authoredAt);
    expect(r.events[0]).toMatchObject({ type: 'commit-created', replaces: old.hash });
    expect(gitText(r).split('\n')[1]).toBe(' Date: Tue Sep 1 09:00:00 2026 +0000');
  });

  it('--amend keeps the old message without -m', () => {
    const r = runAll(
      [
        'git init',
        'git add a.txt',
        'git commit -m "Keep me"',
        'git add .',
        'git commit --amend --no-edit',
      ],
      withFiles(),
    );
    expect(headCommit(r.state.git!)!.message).toBe('Keep me');
  });

  it('--amend needs a commit', () => {
    const r = execute(
      runAll(['git init', 'git add .'], withFiles()).state,
      'git commit --amend -m "x"',
    );
    expect(gitText(r)).toBe('fatal: You have nothing to amend.');
  });

  it('records each move of HEAD in the reflog', () => {
    const r = runAll(
      ['git init', 'git add .', 'git commit -m "One"', 'echo 2 > a.txt', 'git commit -am "Two"'],
      withFiles(),
    );
    expect(r.state.git!.reflog.map((e) => e.message)).toEqual([
      'commit (initial): One',
      'commit: Two',
    ]);
  });
});

describe('git log', () => {
  const history = () =>
    runAll(
      [
        'git init',
        'git add a.txt',
        'git commit -m "First"',
        'git add src',
        'git commit -m "Add app" -m "With details"',
      ],
      withFiles(),
    ).state;

  it('shows the history newest first', () => {
    const state = history();
    const repo = state.git!;
    const second = headCommit(repo)!;
    const first = repo.commits[second.parents[0]!]!;
    const r = execute(state, 'git log');
    expect(text(r)).toBe(
      [
        `commit ${second.hash} (HEAD -> main)`,
        'Author: Learner <learner@headstart.dev>',
        'Date:   Tue Sep 1 09:01:00 2026 +0000',
        '',
        '    Add app',
        '',
        '    With details',
        '',
        `commit ${first.hash}`,
        'Author: Learner <learner@headstart.dev>',
        'Date:   Tue Sep 1 09:00:00 2026 +0000',
        '',
        '    First',
      ].join('\n'),
    );
    expect(r.events).toEqual([{ type: 'history-shown', hashes: [second.hash, first.hash] }]);
  });

  it('has a one-line format, a limit and a simple graph', () => {
    const state = history();
    const repo = state.git!;
    const second = headCommit(repo)!;
    const first = repo.commits[second.parents[0]!]!;
    expect(text(execute(state, 'git log --oneline'))).toBe(
      `${shortHash(second.hash)} (HEAD -> main) Add app\n${shortHash(first.hash)} First`,
    );
    expect(text(execute(state, 'git log --oneline -1'))).toBe(
      `${shortHash(second.hash)} (HEAD -> main) Add app`,
    );
    expect(text(execute(state, 'git log --oneline -n 1'))).toBe(
      `${shortHash(second.hash)} (HEAD -> main) Add app`,
    );
    expect(text(execute(state, 'git log --oneline --graph'))).toBe(
      `* ${shortHash(second.hash)} (HEAD -> main) Add app\n* ${shortHash(first.hash)} First`,
    );
  });

  it('explains an empty history', () => {
    const r = execute(runAll(['git init']).state, 'git log');
    expect(r.exitCode).toBe(128);
    expect(gitText(r)).toBe("fatal: your current branch 'main' does not have any commits yet");
  });
});

describe('other git commands', () => {
  it('says honestly when a real command is not supported yet', () => {
    const r = execute(runAll(['git init']).state, 'git push origin main');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toMatch(/does not support it yet/);
  });

  it('rejects made-up commands like Git does', () => {
    const r = execute(runAll(['git init']).state, 'git comit -m x');
    expect(gitText(r)).toBe("git: 'comit' is not a git command. See 'git --help'.");
  });
});
