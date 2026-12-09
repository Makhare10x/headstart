import { describe, expect, it } from 'vitest';
import { createRepoState, execute } from '../src/index';
import { runAll } from './helpers';

describe('execute', () => {
  it('never changes the state it was given', () => {
    const state = createRepoState({ files: { 'a.txt': 'hi\n' } });
    const snapshot = JSON.parse(JSON.stringify(state)) as typeof state;
    execute(state, 'git init');
    execute(state, 'echo more >> a.txt');
    expect(state).toEqual(snapshot);
  });

  it('is deterministic: same commands, same hashes', () => {
    const lines = ['git init', 'echo hi > a.txt', 'git add .', 'git commit -m "One"'];
    expect(runAll(lines).state).toEqual(runAll(lines).state);
  });

  it('returns the original state on a syntax error', () => {
    const state = createRepoState();
    const r = execute(state, 'echo "unfinished > a.txt');
    expect(r.exitCode).toBe(2);
    expect(r.state).toBe(state);
  });

  it('ignores empty lines', () => {
    expect(execute(createRepoState(), '   ')).toMatchObject({
      output: [],
      events: [],
      exitCode: 0,
    });
  });

  it('plays a full beginner session', () => {
    const r = runAll([
      'git init',
      'echo "# My project" > README.md',
      'git status',
      'git add README.md',
      'git commit -m "Add README"',
      'echo "Hello" > hello.txt',
      'git add .',
      'git commit -m "Say hello"',
      'git log --oneline',
    ]);
    expect(r.output).toHaveLength(2);
    expect(r.output[0]!.text).toMatch(/^[0-9a-f]{7} \(HEAD -> main\) Say hello$/);
    expect(Object.keys(r.state.git!.commits)).toHaveLength(2);
  });
});

describe('Georgian tips', () => {
  it('writes HEADstart tips in Georgian but keeps Git output English', () => {
    const r = execute(createRepoState(), 'git status', { locale: 'ka' });
    expect(r.output[0]).toEqual({
      kind: 'err',
      text: 'fatal: not a git repository (or any of the parent directories): .git',
    });
    expect(r.output[1]!.kind).toBe('tip');
    expect(r.output[1]!.text).toMatch(/[ა-ჿ]/);
    expect(execute(createRepoState(), 'git status').output[1]!.text).toMatch(/git init first/);
  });

  it('translates help', () => {
    const r = execute(createRepoState(), 'help', { locale: 'ka' });
    expect(r.output[0]!.text).toBe('HEADstart-ის ტერმინალი');
  });
});
