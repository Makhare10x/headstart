import { describe, expect, it } from 'vitest';
import { createRepoState, execute } from '../src/index';
import { gitText, runAll, text } from './helpers';

describe('echo and redirects', () => {
  it('prints its arguments', () => {
    expect(text(execute(createRepoState(), 'echo Hello   world'))).toBe('Hello world');
  });

  it('creates and overwrites files with >', () => {
    const r = runAll(['echo "one" > a.txt', 'echo two > a.txt']);
    expect(r.state.worktree['a.txt']).toBe('two\n');
    expect(r.events).toEqual([{ type: 'file-written', path: 'a.txt', created: false }]);
  });

  it('appends with >>', () => {
    const r = runAll(['echo one > a.txt', 'echo two >> a.txt']);
    expect(r.state.worktree['a.txt']).toBe('one\ntwo\n');
  });

  it('writes into folders', () => {
    const r = runAll(['echo "x" > src/app.js']);
    expect(r.state.worktree['src/app.js']).toBe('x\n');
  });

  it('refuses to write over a folder', () => {
    const r = execute(runAll(['touch src/a.js']).state, 'echo hi > src');
    expect(r.exitCode).toBe(1);
    expect(gitText(r)).toBe('bash: src: Is a directory');
  });

  it('only allows redirects with echo', () => {
    const r = execute(createRepoState(), 'cat a > b');
    expect(r.exitCode).toBe(2);
  });
});

describe('file commands', () => {
  const start = () => createRepoState({ files: { 'notes.txt': 'hi\n', 'src/app.js': 'code\n' } });

  it('ls lists files and folders', () => {
    expect(text(execute(start(), 'ls'))).toBe('notes.txt  src/');
    expect(text(execute(start(), 'ls src'))).toBe('app.js');
  });

  it('ls -a shows .git once the repo exists', () => {
    const state = execute(start(), 'git init').state;
    expect(text(execute(state, 'ls -a'))).toBe('.git/  notes.txt  src/');
  });

  it('cat shows file content and reports missing files', () => {
    expect(text(execute(start(), 'cat notes.txt'))).toBe('hi');
    const missing = execute(start(), 'cat nope.txt');
    expect(missing.exitCode).toBe(1);
    expect(gitText(missing)).toBe('cat: nope.txt: No such file or directory');
  });

  it('touch creates an empty file once', () => {
    const r = execute(start(), 'touch new.txt notes.txt');
    expect(r.state.worktree['new.txt']).toBe('');
    expect(r.state.worktree['notes.txt']).toBe('hi\n');
    expect(r.events).toEqual([{ type: 'file-written', path: 'new.txt', created: true }]);
  });

  it('rm deletes files and needs -r for folders', () => {
    expect(execute(start(), 'rm notes.txt').state.worktree['notes.txt']).toBeUndefined();
    expect(execute(start(), 'rm src').exitCode).toBe(1);
    expect(Object.keys(execute(start(), 'rm -r src').state.worktree)).toEqual(['notes.txt']);
  });

  it('rm protects .git', () => {
    const state = execute(start(), 'git init').state;
    const r = execute(state, 'rm -rf .git');
    expect(r.exitCode).toBe(1);
    expect(r.state.git).not.toBeNull();
  });

  it('unknown commands explain themselves', () => {
    const r = execute(start(), 'gti status');
    expect(r.exitCode).toBe(127);
    expect(gitText(r)).toBe('bash: gti: command not found');
  });

  it('clear emits an event for the terminal', () => {
    expect(execute(start(), 'clear').events).toEqual([{ type: 'terminal-cleared' }]);
  });
});
