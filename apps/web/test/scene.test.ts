import { createRepoState, execute, type RepoState } from '@headstart/engine';
import { describe, expect, it } from 'vitest';
import { createGameStore } from '../lib/game-store';
import { buildScene, describeScene } from '../lib/scene';

function run(lines: string[], state: RepoState = createRepoState()): RepoState {
  for (const line of lines) state = execute(state, line).state;
  return state;
}

describe('buildScene', () => {
  it('shows files in the working directory before git init', () => {
    const scene = buildScene(createRepoState({ files: { 'a.txt': 'hi\n' } }));
    expect(scene.initialized).toBe(false);
    expect(scene.files).toEqual([{ path: 'a.txt', zone: 'working', state: 'untracked' }]);
  });

  it('moves file cards through the three zones', () => {
    const start = createRepoState({ files: { 'a.txt': 'hi\n', 'b.txt': 'b\n' } });
    const staged = buildScene(run(['git init', 'git add a.txt'], start));
    expect(staged.files).toEqual([
      { path: 'a.txt', zone: 'staging', state: 'staged' },
      { path: 'b.txt', zone: 'working', state: 'untracked' },
    ]);
    const committed = buildScene(
      run(['git init', 'git add a.txt', 'git commit -m one', 'echo x >> a.txt'], start),
    );
    expect(committed.files[0]).toEqual({ path: 'a.txt', zone: 'working', state: 'modified' });
  });

  it('lays commits out left to right on the main lane', () => {
    const state = run([
      'git init',
      'echo 1 > a',
      'git add .',
      'git commit -m one',
      'echo 2 > a',
      'git commit -am two',
    ]);
    const scene = buildScene(state);
    expect(scene.commits.map((c) => [c.subject, c.x, c.lane])).toEqual([
      ['one', 0, 0],
      ['two', 1, 0],
    ]);
    expect(scene.branches).toEqual([{ name: 'main', hash: scene.commits[1]!.hash, lane: 0 }]);
    expect(scene.head).toEqual({ branch: 'main', hash: scene.commits[1]!.hash, detached: false });
    expect(describeScene(scene)).toContain('HEAD is on branch main. 2 commits');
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
