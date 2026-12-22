import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Terminal, type TerminalEntry } from '../src/index';

afterEach(cleanup);

const input = () => screen.getByLabelText('Type a command') as HTMLInputElement;

describe('<Terminal />', () => {
  it('submits the typed line on Enter and clears the input', () => {
    const onSubmit = vi.fn();
    render(<Terminal entries={[]} onSubmit={onSubmit} />);
    fireEvent.change(input(), { target: { value: 'git status' } });
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledWith('git status');
    expect(input().value).toBe('');
  });

  it('paints coloured spans with hs-term classes', () => {
    const entries: TerminalEntry[] = [
      {
        id: 0,
        command: 'git status',
        output: [
          {
            kind: 'out',
            text: '\tmodified:   a.txt',
            spans: [{ text: '\t' }, { text: 'modified:   a.txt', color: 'red' }],
          },
        ],
      },
    ];
    render(<Terminal entries={entries} onSubmit={() => {}} />);
    const span = screen.getByText('modified: a.txt', { normalizer: (t) => t.replace(/\s+/g, ' ') });
    expect(span.className).toBe('hs-term-red');
  });

  it('recalls earlier commands with the up arrow', () => {
    render(<Terminal entries={[]} onSubmit={() => {}} />);
    for (const cmd of ['git init', 'git status']) {
      fireEvent.change(input(), { target: { value: cmd } });
      fireEvent.keyDown(input(), { key: 'Enter' });
    }
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(input().value).toBe('git status');
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(input().value).toBe('git init');
  });

  it('completes with Tab', () => {
    render(<Terminal entries={[]} onSubmit={() => {}} complete={(l) => `${l}mit `} />);
    fireEvent.change(input(), { target: { value: 'git com' } });
    fireEvent.keyDown(input(), { key: 'Tab' });
    expect(input().value).toBe('git commit ');
  });

  it('fills the input from a chip', async () => {
    render(<Terminal entries={[]} onSubmit={() => {}} chips={['git add .']} />);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'git add .' })));
    expect(input().value).toBe('git add .');
  });

  it('shows output with tips marked', () => {
    const entries: TerminalEntry[] = [
      {
        id: 1,
        command: 'git log',
        output: [
          { kind: 'err', text: 'fatal: no commits yet' },
          { kind: 'tip', text: 'Make a commit first.' },
        ],
      },
    ];
    render(<Terminal entries={entries} onSubmit={() => {}} />);
    expect(screen.getByText('fatal: no commits yet').className).toBe('hs-term-err');
    expect(screen.getByText('→ Make a commit first.')).toBeTruthy();
  });
  it('shows only the log when read-only', () => {
    const entries: TerminalEntry[] = [{ id: 1, command: 'git init', output: [] }];
    render(<Terminal entries={entries} onSubmit={() => {}} chips={['git status']} readOnly />);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByText('git status')).toBeNull();
    expect(screen.getByText('git init')).toBeTruthy();
  });
  it('puts a tapped hash from the output into the input line', () => {
    const entries: TerminalEntry[] = [
      {
        id: 1,
        command: 'git log --oneline',
        output: [{ kind: 'out', text: '9f19296 Add cheese' }],
      },
    ];
    render(<Terminal entries={entries} onSubmit={() => {}} labels={{ hash: 'Use' }} />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'echo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use: 9f19296' }));
    expect(input.value).toBe('echo 9f19296');
  });

  it('has no hash buttons when read-only', () => {
    const entries: TerminalEntry[] = [
      {
        id: 1,
        command: 'git log --oneline',
        output: [{ kind: 'out', text: '9f19296 Add cheese' }],
      },
    ];
    render(<Terminal entries={entries} onSubmit={() => {}} readOnly />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText(/9f19296 Add cheese/)).toBeTruthy();
  });
});
