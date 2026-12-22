import { createRepoState, execute, type RepoState } from '@headstart/engine';
import { describe, expect, it } from 'vitest';
import { treeRows } from '../lib/file-tree';
import { createGameStore } from '../lib/game-store';
import { branchColor, buildScene, copyOrigins, describeEvents, describeScene } from '../lib/scene';

function run(lines: string[], state: RepoState = createRepoState()): RepoState {
  for (const line of lines) state = execute(state, line).state;
  return state;
}

const committed = () =>
  run(['git init', 'echo 1 > a', 'git add .', 'git commit -m one'], createRepoState());

describe('buildScene files', () => {
  it('shows files as untracked before git init', () => {
    const scene = buildScene(createRepoState({ files: { 'a.txt': 'hi\n' } }));
    expect(scene.initialized).toBe(false);
    expect(scene.files).toEqual([{ path: 'a.txt', work: 'untracked', staged: null }]);
  });

  it('tracks the working copy and the staging area separately', () => {
    const start = createRepoState({ files: { 'a.txt': 'hi\n', 'b.txt': 'b\n' } });
    const staged = buildScene(run(['git init', 'git add a.txt'], start));
    expect(staged.files).toEqual([
      { path: 'a.txt', work: 'clean', staged: 'added' },
      { path: 'b.txt', work: 'untracked', staged: null },
    ]);
    expect(staged.stagedCount).toBe(1);
    const edited = buildScene(
      run(
        [
          'git init',
          'git add a.txt',
          'git commit -m one',
          'echo x >> a.txt',
          'git add a.txt',
          'echo y >> a.txt',
        ],
        start,
      ),
    );
    expect(edited.files[0]).toEqual({ path: 'a.txt', work: 'modified', staged: 'modified' });
  });

  it('keeps deleted files visible', () => {
    const scene = buildScene(run(['rm a'], committed()));
    expect(scene.files).toEqual([{ path: 'a', work: 'deleted', staged: null }]);
  });

  it('flattens paths into a folder tree', () => {
    const rows = treeRows([
      { path: 'z.txt', work: 'clean', staged: null },
      { path: 'src/app.js', work: 'clean', staged: null },
      { path: 'src/lib/x.js', work: 'clean', staged: null },
    ]);
    expect(rows.map((r) => `${r.depth}:${r.name}`)).toEqual([
      '0:src',
      '1:lib',
      '2:x.js',
      '1:app.js',
      '0:z.txt',
    ]);
  });
});

describe('buildScene graph', () => {
  it('lays commits out left to right on the main lane', () => {
    const state = run(['echo 2 > a', 'git commit -am two'], committed());
    const scene = buildScene(state);
    expect(scene.commits.map((c) => [c.subject, c.x, c.lane])).toEqual([
      ['one', 0, 0],
      ['two', 1, 0],
    ]);
    expect(scene.branches).toEqual([
      { name: 'main', hash: scene.commits[1]!.hash, lane: 0, color: 0 },
    ]);
    expect(scene.head).toEqual({ branch: 'main', hash: scene.commits[1]!.hash, detached: false });
    expect(describeScene(scene)).toContain('HEAD is on branch main. 2 commits');
  });

  it('gives a branch its own lane and colour once it has its own commits', () => {
    const fresh = buildScene(run(['git branch feature'], committed()));
    expect(fresh.branches.map((b) => [b.name, b.lane])).toEqual([
      ['main', 0],
      ['feature', 0],
    ]);
    const grown = buildScene(
      run(['git switch -c feature', 'echo f >> a', 'git commit -am f'], committed()),
    );
    const feature = grown.branches.find((b) => b.name === 'feature')!;
    expect(feature.lane).toBe(1);
    expect(feature.color).toBe(branchColor('feature'));
    expect(grown.commits[1]).toMatchObject({ lane: 1, color: feature.color });
    expect(grown.head.branch).toBe('feature');
    expect(grown.lanes).toEqual([
      { name: 'main', color: 0 },
      { name: 'feature', color: feature.color },
    ]);
    expect(buildScene(run(['git init'])).lanes).toEqual([{ name: 'main', color: 0 }]);
  });

  it('captions what the last command did', () => {
    const r = execute(committed(), 'git switch -c idea');
    expect(describeEvents(r.events)).toBe('New branch idea, and HEAD moved onto it');
    expect(describeEvents([])).toBeNull();
  });

  it('captions a detached HEAD', () => {
    const state = run(['echo 2 > a', 'git commit -am two'], committed());
    const r = execute(state, 'git checkout HEAD~1');
    const hash = state.git!.commits[state.git!.branches.main!]!.parents[0]!;
    expect(describeEvents(r.events)).toBe(
      `HEAD detached at ${hash.slice(0, 7)}: it points at a commit, not a branch`,
    );
    const scene = buildScene(r.state);
    expect(scene.head).toEqual({ branch: null, hash, detached: true });
  });

  it('captions git restore', () => {
    const changed = run(['echo 2 > a', 'git add a', 'echo 3 > a'], committed());
    expect(describeEvents(execute(changed, 'git restore a').events)).toBe(
      'a is back to its saved version',
    );
    expect(describeEvents(execute(changed, 'git restore --staged a').events)).toBe(
      'a left the staging area',
    );
  });

  it('captions git rm and git mv', () => {
    expect(describeEvents(execute(committed(), 'git rm a').events)).toBe(
      'a deleted, and Git no longer tracks it',
    );
    expect(describeEvents(execute(committed(), 'git rm --cached a').events)).toBe(
      'Git no longer tracks a, but the file stays in your folder',
    );
    const moved = execute(committed(), 'git mv a b');
    expect(describeEvents(moved.events)).toBe('a moved to b');
    expect(buildScene(moved.state).files).toEqual([
      { path: 'b', work: 'clean', staged: 'renamed', from: 'a' },
    ]);
  });
});

describe('game store', () => {
  it('runs commands, keeps the terminal log and can undo', () => {
    const store = createGameStore({ 'a.txt': 'hi\n' });
    store.getState().run('git init');
    store.getState().run('git status');
    expect(store.getState().entries).toHaveLength(2);
    expect(store.getState().past).toHaveLength(1);
    store.getState().undo();
    expect(store.getState().repo.git).toBeNull();
  });

  it('applies level setup on reset', () => {
    const store = createGameStore({ 'a.txt': 'hi\n' }, ['git init']);
    expect(store.getState().repo.git).not.toBeNull();
    store.getState().run('clear');
    expect(store.getState().entries).toEqual([]);
  });
});

describe('merges in the scene', () => {
  const split = () =>
    run(
      [
        'git switch -c side',
        'echo side > a',
        'git commit -am side',
        'git switch main',
        'echo main > a',
        'git commit -am main',
      ],
      committed(),
    );

  it('marks conflicted files and the waiting merge', () => {
    const before = split();
    const r = execute(before, 'git merge side');
    expect(describeEvents(r.events)).toBe(
      'side could not be merged by itself: 1 file has a conflict',
    );
    const scene = buildScene(r.state);
    expect(scene.files).toEqual([{ path: 'a', work: 'conflict', staged: null }]);
    expect(scene.merge).toEqual({
      kind: 'merge',
      hash: before.git!.branches.side,
      conflicts: ['a'],
    });
    expect(describeScene(scene)).toContain('1 file is in conflict');

    const resolved = execute(run(['echo both > a'], r.state), 'git add a');
    expect(describeEvents(resolved.events)).toBe('Conflict in a marked as resolved');
    expect(buildScene(resolved.state).merge).toEqual({
      kind: 'merge',
      hash: before.git!.branches.side,
      conflicts: [],
    });
    const done = execute(resolved.state, 'git commit');
    expect(describeEvents(done.events)).toMatch(/^Merge commit [0-9a-f]{7} joins two branches$/);
    expect(buildScene(done.state).merge).toBeNull();
    expect(describeEvents(execute(r.state, 'git merge --abort').events)).toBe(
      'Merge aborted: everything is back as it was',
    );
  });

  it('describes a fast-forward', () => {
    const state = run(
      [
        'git branch ahead',
        'git switch ahead',
        'echo 2 >> a',
        'git commit -am two',
        'git switch main',
      ],
      committed(),
    );
    const r = execute(state, 'git merge ahead');
    expect(describeEvents(r.events)).toBe(
      `main moved forward to ${state.git!.branches.ahead!.slice(0, 7)}: a fast-forward, no merge commit needed`,
    );
  });
});

describe('World 4 in the scene', () => {
  const short = (hash: string) => hash.slice(0, 7);

  it('captions reset by mode', () => {
    const state = run(['echo 2 >> a', 'git commit -am two'], committed());
    const one = short(committed().git!.branches.main!);
    expect(describeEvents(execute(state, 'git reset --soft HEAD~1').events)).toBe(
      `main moved back to ${one} (--soft: the changes wait in the staging area)`,
    );
    expect(describeEvents(execute(state, 'git reset --hard HEAD~1').events)).toBe(
      `main moved back to ${one} (--hard: the changes are gone)`,
    );
  });

  it('links a revert to the commit it undoes', () => {
    const state = run(['echo 2 >> a', 'git commit -am two'], committed());
    const r = execute(state, 'git revert HEAD');
    const scene = buildScene(r.state);
    const last = scene.commits.at(-1)!;
    expect(last.reverts).toBe(state.git!.branches.main);
    expect(describeEvents(r.events)).toBe(
      `New commit ${last.short} undoes ${short(state.git!.branches.main!)}`,
    );
  });

  it('knows where cherry-picked commits come from', () => {
    const state = run(
      ['git switch -c side', 'echo s > s', 'git add s', 'git commit -m side', 'git switch main'],
      committed(),
    );
    const r = execute(state, 'git cherry-pick side');
    const copy = r.state.git!.branches.main!;
    expect(copyOrigins(r.events)).toEqual(new Map([[copy, state.git!.branches.side]]));
    expect(describeEvents(r.events)).toBe(
      `${short(copy)} is a copy of ${short(state.git!.branches.side!)}`,
    );
  });

  it('shows the stash drawer and captions saving and popping', () => {
    const dirty = run(['echo 2 >> a'], committed());
    const saved = execute(dirty, 'git stash');
    expect(describeEvents(saved.events)).toBe('1 changed file went into the stash drawer');
    const scene = buildScene(saved.state);
    expect(scene.stash).toEqual([
      { name: 'stash@{0}', message: expect.stringMatching(/^WIP on main: /), paths: ['a'] },
    ]);
    expect(describeScene(scene)).toContain('1 entry is saved in the stash.');
    const popped = execute(saved.state, 'git stash pop');
    expect(describeEvents(popped.events)).toBe(
      '1 file came back from the stash, and the entry was dropped',
    );
    expect(buildScene(popped.state).stash).toEqual([]);
  });

  it('shows a rebase that stopped on a conflict', () => {
    const state = run(
      [
        'git switch -c side',
        'echo side > a',
        'git commit -am side',
        'git switch main',
        'echo main > a',
        'git commit -am main',
        'git switch side',
      ],
      committed(),
    );
    const r = execute(state, 'git rebase main');
    expect(describeEvents(r.events)).toMatch(
      /^The rebase of [0-9a-f]{7} stopped: 1 file has a conflict$/,
    );
    const scene = buildScene(r.state);
    expect(scene.merge?.kind).toBe('rebase');
    expect(scene.rebase).toEqual({ branch: 'side', left: 0 });
    expect(describeEvents(execute(r.state, 'git rebase --abort').events)).toBe(
      'The rebase was aborted: everything is back as it was',
    );
  });
});
