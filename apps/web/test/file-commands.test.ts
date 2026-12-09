import { createRepoState, execute, type RepoState } from '@headstart/engine';
import { describe, expect, it } from 'vitest';
import {
  appendLineCommand,
  cleanFileName,
  createFileCommand,
  deleteFileCommand,
  replaceFileCommand,
} from '../lib/file-commands';

function run(state: RepoState, line: string): RepoState {
  const result = execute(state, line);
  expect(result.exitCode, line).toBe(0);
  return result.state;
}

describe('file button commands', () => {
  it('create, append, replace and delete files through the real shell', () => {
    let state = createRepoState();
    state = run(state, createFileCommand('notes.txt', 'Hello'));
    expect(createFileCommand('notes.txt', 'Hello')).toBe('echo "Hello" > notes.txt');
    state = run(state, appendLineCommand('notes.txt', 'More'));
    expect(state.worktree['notes.txt']).toBe('Hello\nMore\n');
    state = run(state, replaceFileCommand('notes.txt', 'Fresh'));
    expect(state.worktree['notes.txt']).toBe('Fresh\n');
    state = run(state, deleteFileCommand('notes.txt'));
    expect(state.worktree).toEqual({});
  });

  it('keeps quotes, dollars and spaces safe', () => {
    let state = createRepoState();
    state = run(state, createFileCommand('my notes.txt', 'say "hi" $HOME `x` \\'));
    expect(state.worktree['my notes.txt']).toBe('say "hi" $HOME `x` \\\n');
  });

  it('makes an empty file with touch and cleans names', () => {
    expect(createFileCommand('src/app.js', '')).toBe('touch src/app.js');
    expect(run(createRepoState(), 'touch src/app.js').worktree).toEqual({ 'src/app.js': '' });
    expect(cleanFileName('  /a.txt ')).toBe('a.txt');
    expect(cleanFileName('   ')).toBeNull();
    expect(cleanFileName('src/')).toBeNull();
  });
});
