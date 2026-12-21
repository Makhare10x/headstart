import { createRepoState, execute } from '@headstart/engine';
import { describe, expect, it } from 'vitest';
import {
  complete,
  completions,
  createHistory,
  historyDown,
  historyUp,
  pushHistory,
} from '../src/index';

describe('history', () => {
  it('walks back and forward and keeps the draft', () => {
    let h = pushHistory(pushHistory(createHistory(), 'git init'), 'git status');
    let line: string;
    [h, line] = historyUp(h, 'git ad');
    expect(line).toBe('git status');
    [h, line] = historyUp(h, line);
    expect(line).toBe('git init');
    [h, line] = historyUp(h, line);
    expect(line).toBe('git init');
    [h, line] = historyDown(h, line);
    expect(line).toBe('git status');
    [h, line] = historyDown(h, line);
    expect(line).toBe('git ad');
  });

  it('skips blank lines and repeats', () => {
    const h = ['ls', 'ls', '  ', 'git log'].reduce(pushHistory, createHistory());
    expect(h.entries).toEqual(['ls', 'git log']);
  });
});

describe('completion', () => {
  const state = createRepoState({ files: { 'notes.txt': '', 'new.txt': '' } });

  it('completes commands, git subcommands and file names', () => {
    expect(completions(state, 'g')).toEqual(['git']);
    expect(complete(state, 'git com')).toBe('git commit ');
    expect(completions(state, 'git add n')).toEqual(['new.txt', 'notes.txt']);
    expect(complete(state, 'git add no')).toBe('git add notes.txt ');
  });

  it('offers tracked files already deleted from the folder to git rm', () => {
    let s = execute(state, 'git init').state;
    s = execute(s, 'git add .').state;
    s = execute(s, 'rm notes.txt').state;
    expect(completions(s, 'git rm n')).toEqual(['new.txt', 'notes.txt']);
    expect(completions(s, 'git add no')).toEqual([]);
  });

  it('leaves the line alone when the choice is unclear', () => {
    expect(complete(state, 'git add n')).toBe('git add n');
  });
});
