'use client';

import {
  createRepoState,
  execute,
  getStatus,
  headCommit,
  reachableCommits,
  shortHash,
  type OutputLine,
  type RepoState,
} from '@headstart/engine';
import { complete, createHistory, historyDown, historyUp, pushHistory } from '@headstart/terminal';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

interface Entry {
  id: number;
  command: string;
  output: OutputLine[];
}

const START_FILES = { 'recipe.txt': 'Khachapuri\n- cheese\n- dough\n' };
const CHIPS = [
  'git init',
  'git status',
  'git add .',
  'git commit -m ""',
  'git log --oneline',
  'ls',
];

const LINE_STYLE: Record<OutputLine['kind'], string> = {
  out: 'text-text-primary',
  err: 'text-brand-hot',
  tip: 'text-yellow',
};

export function Playground() {
  const [state, setState] = useState<RepoState>(() => createRepoState({ files: START_FILES }));
  const [entries, setEntries] = useState<Entry[]>([]);
  const [line, setLine] = useState('');
  const [history, setHistory] = useState(createHistory);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [entries]);

  function run(command: string) {
    const result = execute(state, command);
    setState(result.state);
    setHistory((h) => pushHistory(h, command));
    setLine('');
    if (result.events.some((e) => e.type === 'terminal-cleared')) {
      setEntries([]);
      return;
    }
    setEntries((list) => [...list, { id: nextId.current++, command, output: result.output }]);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      run(line);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const [h, text] = historyUp(history, line);
      setHistory(h);
      setLine(text);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      const [h, text] = historyDown(history, line);
      setHistory(h);
      setLine(text);
    } else if (event.key === 'Tab') {
      event.preventDefault();
      setLine(complete(state, line));
    }
  }

  function pickChip(chip: string) {
    setLine(chip);
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    // Put the caret inside the empty quotes of a commit message.
    const caret = chip.endsWith('""') ? chip.length - 1 : chip.length;
    requestAnimationFrame(() => input.setSelectionRange(caret, caret));
  }

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_280px]">
      <section aria-label="Terminal" className="flex min-h-[420px] flex-col rounded-md bg-bg-100">
        <div
          className="flex-1 overflow-y-auto p-4 font-mono text-sm leading-relaxed"
          onClick={() => inputRef.current?.focus()}
          role="log"
          aria-live="polite"
        >
          {entries.length === 0 && (
            <p className="text-text-secondary">
              Type help to see the commands. Start with git init.
            </p>
          )}
          {entries.map((entry) => (
            <div key={entry.id} className="mb-2">
              <p>
                <span className="text-neon-green">$</span> {entry.command}
              </p>
              {entry.output.map((out, i) => (
                <p key={i} className={`whitespace-pre-wrap ${LINE_STYLE[out.kind]}`}>
                  {out.kind === 'tip' ? `→ ${out.text}` : out.text.replaceAll('\t', '        ')}
                </p>
              ))}
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <div className="flex flex-wrap gap-2 border-t border-bg-300 px-4 py-2">
          {CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => pickChip(chip)}
              className="rounded-sm bg-bg-000 px-3 py-1 font-mono text-xs transition-shadow hover:shadow-hard-sm"
            >
              {chip}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 border-t border-bg-300 px-4 py-3 font-mono text-sm">
          <span className="text-neon-green" aria-hidden>
            $
          </span>
          <span className="sr-only">Command</span>
          <input
            ref={inputRef}
            value={line}
            onChange={(e) => setLine(e.target.value)}
            onKeyDown={onKeyDown}
            autoFocus
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            className="flex-1 bg-transparent outline-none"
          />
        </label>
      </section>
      <RepoSummary state={state} />
    </div>
  );
}

/** A text picture of the repository; the 3D view will sit next to it and this stays for screen readers. */
function RepoSummary({ state }: { state: RepoState }) {
  const repo = state.git;
  if (!repo) {
    return (
      <aside className="rounded-md bg-bg-100 p-4 text-sm text-text-secondary">
        No repository yet. Files: {Object.keys(state.worktree).join(', ') || 'none'}
      </aside>
    );
  }
  const status = getStatus(state)!;
  const head = headCommit(repo);
  const commits = head ? reachableCommits(repo, [head.hash]).slice(0, 6) : [];
  const where =
    repo.head.kind === 'branch' ? repo.head.name : `detached at ${shortHash(repo.head.hash)}`;

  const group = (title: string, color: string, items: string[]) => (
    <div>
      <h3 className="font-ui text-xs text-text-secondary uppercase">{title}</h3>
      {items.length === 0 ? (
        <p className="text-text-secondary">-</p>
      ) : (
        items.map((item) => (
          <p key={item} className={`font-mono ${color}`}>
            {item}
          </p>
        ))
      )}
    </div>
  );

  return (
    <aside
      aria-label="Repository summary"
      className="flex flex-col gap-3 rounded-md bg-bg-100 p-4 text-sm"
    >
      <p>
        HEAD → <span className="font-mono text-brand-hot">{where}</span>
      </p>
      {group('Untracked', 'text-state-untracked', status.untracked)}
      {group(
        'Modified',
        'text-state-modified',
        status.unstaged.map((c) => `${c.change}: ${c.path}`),
      )}
      {group(
        'Staged',
        'text-state-staged',
        status.staged.map((c) => `${c.change}: ${c.path}`),
      )}
      {group(
        'Commits',
        'text-state-committed',
        commits.map((c) => `${shortHash(c.hash)} ${c.message.split('\n')[0]}`),
      )}
    </aside>
  );
}
