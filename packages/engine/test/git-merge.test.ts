import { describe, expect, it } from 'vitest';
import { createRepoState, execute, getStatus, merge3, shortHash } from '../src/index';
import { gitText, runAll, text, tips } from './helpers';

/** main: Soups + Salads; `salads` is one commit ahead with a salad. */
const aheadBranch = () =>
  runAll(
    [
      'git init',
      'git add .',
      'git commit -m start',
      'git switch -c salads',
      'echo "- tomato" >> salads.txt',
      'git commit -am salad',
      'git switch main',
    ],
    createRepoState({ files: { 'soups.txt': 'Soups\n', 'salads.txt': 'Salads\n' } }),
  ).state;

/** Both branches have a commit; they touch different files. */
const diverged = () =>
  runAll(
    [
      'git switch -c side',
      'echo "- borscht" >> soups.txt',
      'git commit -am borscht',
      'git switch main',
      'echo "- caesar" >> salads.txt',
      'git commit -am caesar',
    ],
    aheadBranch(),
  ).state;

/** title.txt changed on both branches; soups.txt only on family. */
const conflicted = () =>
  runAll(
    [
      'git init',
      'git add .',
      'git commit -m start',
      'git switch -c family',
      'echo "Family recipes" > title.txt',
      'echo "- kharcho" >> soups.txt',
      'git commit -am family',
      'git switch main',
      'echo "Our recipes" > title.txt',
      'git commit -am ours',
    ],
    createRepoState({ files: { 'title.txt': 'Grandma recipes\n', 'soups.txt': 'Soups\n' } }),
  ).state;

describe('merge3', () => {
  const labels = { ours: 'HEAD', theirs: 'side' };

  it('takes changes from both sides when they touch different lines', () => {
    const base = 'a\nb\nc\nd\ne\nf\ng\n';
    const r = merge3(base, 'a\nb\nc\nd\ne\nf\nG\n', 'A\nb\nc\nd\ne\nf\ng\n', labels);
    expect(r).toEqual({ text: 'A\nb\nc\nd\ne\nf\nG\n', conflicts: 0 });
  });

  it('writes conflict markers when both sides change the same line', () => {
    const r = merge3('Grandma\n', 'Ours\n', 'Family\n', labels);
    expect(r.conflicts).toBe(1);
    expect(r.text).toBe('<<<<<<< HEAD\nOurs\n=======\nFamily\n>>>>>>> side\n');
  });

  it('takes an identical change once', () => {
    expect(merge3('a\n', 'b\n', 'b\n', labels)).toEqual({ text: 'b\n', conflicts: 0 });
  });

  it('treats changes on touching lines as a conflict, like Git', () => {
    // Checked against git merge-file.
    const r = merge3('a\nb\nc\n', 'a\nB\nc\n', 'a\nb\nC\n', labels);
    expect(r.text).toBe('a\n<<<<<<< HEAD\nB\nc\n=======\nb\nC\n>>>>>>> side\n');
  });

  it('keeps lines both sides added at the edges outside the markers', () => {
    const r = merge3('', 'same\nours\n', 'same\ntheirs\n', labels);
    expect(r.text).toBe('same\n<<<<<<< HEAD\nours\n=======\ntheirs\n>>>>>>> side\n');
  });
});

describe('git merge: fast-forward', () => {
  it('moves the branch forward and prints the stat like Git', () => {
    const state = aheadBranch();
    const from = state.git!.branches.main!;
    const to = state.git!.branches.salads!;
    const r = execute(state, 'git merge salads');
    expect(r.exitCode).toBe(0);
    expect(gitText(r)).toBe(
      [
        `Updating ${shortHash(from)}..${shortHash(to)}`,
        'Fast-forward',
        ' salads.txt | 1 +',
        ' 1 file changed, 1 insertion(+)',
      ].join('\n'),
    );
    expect(r.state.git!.branches.main).toBe(to);
    expect(r.state.worktree['salads.txt']).toBe('Salads\n- tomato\n');
    expect(r.state.git!.reflog.at(-1)!.message).toBe('merge salads: Fast-forward');
    expect(r.events).toContainEqual({
      type: 'merge-fast-forward',
      branch: 'main',
      from,
      to,
      merged: 'salads',
    });
    expect(tips(r)[0]).toMatch(/moved it forward/);
  });

  it('pads names and counts and lists new files', () => {
    const state = runAll(
      [
        'git switch salads',
        'echo n > new.txt',
        'echo 1 > multi.txt',
        ...Array.from({ length: 12 }, (_, i) => `echo ${i + 2} >> multi.txt`),
        'git add .',
        'git commit -m more',
        'git switch main',
      ],
      aheadBranch(),
    ).state;
    const lines = gitText(execute(state, 'git merge salads')).split('\n').slice(2);
    expect(lines).toEqual([
      ' multi.txt  | 13 +++++++++++++',
      ' new.txt    |  1 +',
      ' salads.txt |  1 +',
      ' 3 files changed, 15 insertions(+)',
      ' create mode 100644 multi.txt',
      ' create mode 100644 new.txt',
    ]);
  });

  it('says when there is nothing to merge', () => {
    const state = runAll(['git merge salads'], aheadBranch()).state;
    const r = execute(state, 'git merge salads');
    expect(gitText(r)).toBe('Already up to date.');
    expect(r.state).toEqual(state);
    expect(gitText(execute(state, 'git merge main'))).toBe('Already up to date.');
  });

  it('refuses to overwrite local changes and changes nothing', () => {
    const state = runAll(['echo dirty >> salads.txt'], aheadBranch()).state;
    const r = execute(state, 'git merge salads');
    expect(r.exitCode).toBe(1);
    expect(gitText(r).split('\n').slice(1)).toEqual([
      'error: Your local changes to the following files would be overwritten by merge:',
      '\tsalads.txt',
      'Please commit your changes or stash them before you merge.',
      'Aborting',
    ]);
    expect(r.state.git).toEqual(state.git);
    expect(r.state.worktree).toEqual(state.worktree);
  });

  it('refuses to overwrite an untracked file', () => {
    const base = runAll(
      [
        'git switch salads',
        'echo n > new.txt',
        'git add .',
        'git commit -m new',
        'git switch main',
      ],
      aheadBranch(),
    ).state;
    const r = execute(runAll(['echo mine > new.txt'], base).state, 'git merge salads');
    expect(r.exitCode).toBe(1);
    expect(gitText(r).split('\n').slice(1, 3)).toEqual([
      'error: The following untracked working tree files would be overwritten by merge:',
      '\tnew.txt',
    ]);
  });

  it('makes a merge commit with --no-ff, and fails with --ff-only on diverged branches', () => {
    const noFf = execute(aheadBranch(), 'git merge --no-ff salads');
    expect(gitText(noFf).split('\n')[0]).toBe("Merge made by the 'ort' strategy.");
    const head = noFf.state.git!.commits[noFf.state.git!.branches.main!]!;
    expect(head.parents).toHaveLength(2);
    expect(head.message).toBe("Merge branch 'salads'");

    const r = execute(diverged(), 'git merge --ff-only side');
    expect(r.exitCode).toBe(128);
    expect(gitText(r).split('\n').at(-1)).toBe('fatal: Not possible to fast-forward, aborting.');
  });
});

describe('git merge: three-way', () => {
  it('creates a merge commit with two parents', () => {
    const state = diverged();
    const main = state.git!.branches.main!;
    const side = state.git!.branches.side!;
    const r = execute(state, 'git merge side');
    expect(r.exitCode).toBe(0);
    expect(gitText(r)).toBe(
      [
        "Merge made by the 'ort' strategy.",
        ' soups.txt | 1 +',
        ' 1 file changed, 1 insertion(+)',
      ].join('\n'),
    );
    const repo = r.state.git!;
    const commit = repo.commits[repo.branches.main!]!;
    expect(commit.parents).toEqual([main, side]);
    expect(commit.message).toBe("Merge branch 'side'");
    expect(r.state.worktree['soups.txt']).toBe('Soups\n- borscht\n');
    expect(r.state.worktree['salads.txt']).toBe('Salads\n- caesar\n');
    expect(getStatus(r.state)!.staged).toEqual([]);
    expect(repo.reflog.at(-1)!.message).toBe("merge side: Merge made by the 'ort' strategy.");
    expect(r.events.map((e) => e.type)).toContain('commit-created');
  });

  it('names the target branch when it is not main, and takes -m', () => {
    const state = runAll(
      ['git switch -c work', 'echo w >> salads.txt', 'git commit -am w'],
      diverged(),
    ).state;
    const r = execute(state, 'git merge side');
    const repo = r.state.git!;
    expect(repo.commits[repo.branches.work!]!.message).toBe("Merge branch 'side' into work");
    const m = execute(state, 'git merge -m "Join side" side');
    expect(m.state.git!.commits[m.state.git!.branches.work!]!.message).toBe('Join side');
  });

  it('merges different lines of the same file', () => {
    const state = runAll(
      [
        'git init',
        'git add .',
        'git commit -m start',
        'git switch -c side',
        'echo A > list.txt',
        'echo b >> list.txt',
        'echo c >> list.txt',
        'git commit -am side',
        'git switch main',
        'echo a > list.txt',
        'echo b >> list.txt',
        'echo C >> list.txt',
        'git commit -am main',
      ],
      createRepoState({ files: { 'list.txt': 'a\nb\nc\n' } }),
    ).state;
    // Changes on lines 1 and 3 touch line 2 on neither side, so they merge.
    const r = execute(state, 'git merge side');
    expect(gitText(r).split('\n')[0]).toBe('Auto-merging list.txt');
    expect(r.exitCode).toBe(0);
    expect(r.state.worktree['list.txt']).toBe('A\nb\nC\n');
  });

  it('refuses to start with staged changes', () => {
    const state = runAll(['echo s >> salads.txt', 'git add salads.txt'], diverged()).state;
    const r = execute(state, 'git merge side');
    expect(r.exitCode).toBe(2);
    expect(gitText(r)).toBe(
      [
        'error: Your local changes to the following files would be overwritten by merge:',
        '  salads.txt',
        'Merge with strategy ort failed.',
      ].join('\n'),
    );
    expect(r.state.git).toEqual(state.git);
  });

  it('keeps unstaged changes to files the merge does not touch', () => {
    const state = runAll(['echo note >> salads.txt'], diverged()).state;
    const r = execute(state, 'git merge side');
    expect(r.exitCode).toBe(0);
    expect(r.state.worktree['salads.txt']).toBe('Salads\n- caesar\nnote\n');
  });

  it('explains bad names and missing arguments', () => {
    const state = diverged();
    const bad = execute(state, 'git merge nope');
    expect(bad.exitCode).toBe(1);
    expect(gitText(bad)).toBe('merge: nope - not something we can merge');
    const none = execute(state, 'git merge');
    expect(none.exitCode).toBe(128);
    expect(gitText(none)).toBe('fatal: No remote for the current branch.');
  });
});

describe('git merge: conflicts', () => {
  it('stops with conflict markers and Git’s messages', () => {
    const state = conflicted();
    const r = execute(state, 'git merge family');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toBe(
      [
        'Auto-merging title.txt',
        'CONFLICT (content): Merge conflict in title.txt',
        'Automatic merge failed; fix conflicts and then commit the result.',
      ].join('\n'),
    );
    expect(r.state.worktree['title.txt']).toBe(
      '<<<<<<< HEAD\nOur recipes\n=======\nFamily recipes\n>>>>>>> family\n',
    );
    expect(r.state.worktree['soups.txt']).toBe('Soups\n- kharcho\n');
    expect(r.state.git!.merge).toMatchObject({
      head: state.git!.branches.family,
      origHead: state.git!.branches.main,
      message: "Merge branch 'family'",
      conflicts: { 'title.txt': 'both-modified' },
    });
    expect(r.events).toContainEqual({
      type: 'merge-conflict',
      paths: ['title.txt'],
      merged: 'family',
      hash: state.git!.branches.family!,
    });
    expect(tips(r)[0]).toMatch(/<<<<<<</);
  });

  it('shows unmerged paths in git status', () => {
    const merging = execute(conflicted(), 'git merge family').state;
    expect(gitText(execute(merging, 'git status'))).toBe(
      [
        'On branch main',
        'You have unmerged paths.',
        '  (fix conflicts and run "git commit")',
        '  (use "git merge --abort" to abort the merge)',
        '',
        'Changes to be committed:',
        '\tmodified:   soups.txt',
        '',
        'Unmerged paths:',
        '  (use "git add <file>..." to mark resolution)',
        '\tboth modified:   title.txt',
      ].join('\n'),
    );
    expect(gitText(execute(merging, 'git status -s'))).toBe('M  soups.txt\nUU title.txt');
  });

  it('shows the combined diff and the unmerged path in --staged', () => {
    const merging = execute(conflicted(), 'git merge family').state;
    const diff = gitText(execute(merging, 'git diff'));
    expect(diff.split('\n').slice(2)).toEqual([
      '--- a/title.txt',
      '+++ b/title.txt',
      '@@@ -1,1 -1,1 +1,5 @@@',
      '++<<<<<<< HEAD',
      ' +Our recipes',
      '++=======',
      '+ Family recipes',
      '++>>>>>>> family',
    ]);
    expect(diff.split('\n')[0]).toBe('diff --cc title.txt');
    expect(gitText(execute(merging, 'git diff --staged')).split('\n').at(-1)).toBe(
      '* Unmerged path title.txt',
    );
  });

  it('blocks commit, merge, switch, checkout and restore until resolved', () => {
    const merging = execute(conflicted(), 'git merge family').state;
    const commit = execute(merging, 'git commit -m x');
    expect(commit.exitCode).toBe(128);
    expect(gitText(commit)).toBe(
      [
        'error: Committing is not possible because you have unmerged files.',
        "hint: Fix them up in the work tree, and then use 'git add/rm <file>'",
        'hint: as appropriate to mark resolution and make a commit.',
        'fatal: Exiting because of an unresolved conflict.',
        'U\ttitle.txt',
      ].join('\n'),
    );
    expect(gitText(execute(merging, 'git merge family')).split('\n')[0]).toBe(
      'error: Merging is not possible because you have unmerged files.',
    );
    expect(gitText(execute(merging, 'git switch family'))).toBe(
      'fatal: cannot switch branch while merging\nConsider "git merge --quit" or "git worktree add".',
    );
    const checkout = execute(merging, 'git checkout family');
    expect(checkout.exitCode).toBe(1);
    expect(gitText(checkout)).toBe(
      'error: you need to resolve your current index first\ntitle.txt: needs merge',
    );
    expect(gitText(execute(merging, 'git restore title.txt'))).toBe(
      "error: path 'title.txt' is unmerged",
    );
    expect(execute(merging, 'git commit --amend -m x').exitCode).toBe(128);
  });

  it('finishes with add and a plain commit, using the prepared message', () => {
    const merging = execute(conflicted(), 'git merge family').state;
    const added = runAll(['echo "Family recipes" > title.txt', 'git add title.txt'], merging);
    expect(added.events).toContainEqual({ type: 'conflict-resolved', path: 'title.txt' });
    expect(tips(added)[0]).toMatch(/git commit/);
    expect(gitText(execute(added.state, 'git status')).split('\n').slice(0, 3)).toEqual([
      'On branch main',
      'All conflicts fixed but you are still merging.',
      '  (use "git commit" to conclude merge)',
    ]);

    const done = execute(added.state, 'git commit');
    expect(done.exitCode).toBe(0);
    const repo = done.state.git!;
    const commit = repo.commits[repo.branches.main!]!;
    expect(gitText(done)).toBe(`[main ${shortHash(commit.hash)}] Merge branch 'family'`);
    expect(commit.parents).toEqual([merging.git!.merge!.origHead, merging.git!.merge!.head]);
    expect(commit.files['title.txt']).toBeDefined();
    expect(repo.merge).toBeUndefined();
    expect(repo.reflog.at(-1)!.message).toBe("commit (merge): Merge branch 'family'");
    expect(text(execute(done.state, 'git status'))).toMatch(/working tree clean/);
  });

  it('warns when a staged file still has markers', () => {
    const merging = execute(conflicted(), 'git merge family').state;
    const r = execute(merging, 'git add title.txt');
    expect(r.exitCode).toBe(0);
    expect(tips(r)[0]).toMatch(/conflict markers/);
    expect(r.state.git!.merge!.conflicts).toEqual({});
  });

  it('lets commit -a resolve every conflict, like Git', () => {
    const merging = execute(conflicted(), 'git merge family').state;
    const r = execute(merging, 'git commit -am x');
    expect(r.exitCode).toBe(0);
    expect(r.state.git!.commits[r.state.git!.branches.main!]!.parents).toHaveLength(2);
  });

  it('git merge --continue commits a resolved merge', () => {
    const merging = execute(conflicted(), 'git merge family').state;
    const r = runAll(
      ['echo "Family recipes" > title.txt', 'git add title.txt', 'git merge --continue'],
      merging,
    );
    expect(r.state.git!.merge).toBeUndefined();
    expect(gitText(execute(conflicted(), 'git merge --continue'))).toBe(
      'fatal: There is no merge in progress (MERGE_HEAD missing).',
    );
  });

  it('reports add/add and modify/delete conflicts in path order', () => {
    const state = runAll(
      [
        'git init',
        'git add .',
        'git commit -m start',
        'git switch -c side',
        'rm gone.txt',
        'echo y2 > kept.txt',
        'echo new > both.txt',
        'git add .',
        'git commit -m side',
        'git switch main',
        'echo x2 > gone.txt',
        'rm kept.txt',
        'echo other > both.txt',
        'git add .',
        'git commit -m main',
      ],
      createRepoState({ files: { 'gone.txt': 'x\n', 'kept.txt': 'y\n' } }),
    ).state;
    const r = execute(state, 'git merge side');
    expect(gitText(r)).toBe(
      [
        'Auto-merging both.txt',
        'CONFLICT (add/add): Merge conflict in both.txt',
        'CONFLICT (modify/delete): gone.txt deleted in side and modified in HEAD.  Version HEAD of gone.txt left in tree.',
        'CONFLICT (modify/delete): kept.txt deleted in HEAD and modified in side.  Version side of kept.txt left in tree.',
        'Automatic merge failed; fix conflicts and then commit the result.',
      ].join('\n'),
    );
    expect(r.state.worktree['kept.txt']).toBe('y2\n');
    expect(r.state.worktree['gone.txt']).toBe('x2\n');
    expect(gitText(execute(r.state, 'git status -s'))).toBe(
      'AA both.txt\nUD gone.txt\nDU kept.txt',
    );
    expect(gitText(execute(r.state, 'git status'))).toContain(
      [
        '  (use "git add/rm <file>..." as appropriate to mark resolution)',
        '\tboth added:      both.txt',
        '\tdeleted by them: gone.txt',
        '\tdeleted by us:   kept.txt',
      ].join('\n'),
    );
  });
});

describe('git merge --abort', () => {
  it('puts everything back as it was before the merge', () => {
    const state = runAll(['echo note > notes.txt'], conflicted()).state;
    const merging = execute(state, 'git merge family').state;
    const r = execute(merging, 'git merge --abort');
    expect(r.exitCode).toBe(0);
    expect(gitText(r)).toBe('');
    expect(r.state.worktree).toEqual(state.worktree);
    expect(r.state.git!.index).toEqual(state.git!.index);
    expect(r.state.git!.merge).toBeUndefined();
    expect(r.state.git!.branches).toEqual(state.git!.branches);
    expect(r.events).toContainEqual({ type: 'merge-aborted', hash: state.git!.branches.main! });
  });

  it('fails when no merge is waiting', () => {
    const r = execute(conflicted(), 'git merge --abort');
    expect(r.exitCode).toBe(128);
    expect(gitText(r)).toBe('fatal: There is no merge to abort (MERGE_HEAD missing).');
  });

  it('never changes the state it was given', () => {
    const state = conflicted();
    const copy = JSON.parse(JSON.stringify(state));
    execute(state, 'git merge family');
    expect(state).toEqual(copy);
  });
});
