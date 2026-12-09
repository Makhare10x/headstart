import {
  createRepoState,
  type EngineEvent,
  execute,
  type FileMap,
  type Locale,
  type RepoState,
} from '@headstart/engine';
import type { TerminalEntry } from '@headstart/terminal';
import { create } from 'zustand';

const MAX_UNDO = 50;

export interface GameState {
  repo: RepoState;
  entries: TerminalEntry[];
  /** Events from the last command, for the visualizer to animate. */
  lastEvents: EngineEvent[];
  /** Commands typed in this attempt (for par and stars later). */
  commandCount: number;
  past: RepoState[];
  nextId: number;
  run: (line: string) => void;
  undo: () => void;
  reset: (files?: FileMap, setup?: string[]) => void;
  /** Puts back a saved attempt (Undo starts empty again). */
  restore: (saved: { repo: RepoState; entries: TerminalEntry[]; commandCount: number }) => void;
}

/** The repository a level (or the sandbox) starts from. */
export function startState(files: FileMap = {}, setup: string[] = []): RepoState {
  let state = createRepoState({ files });
  for (const line of setup) state = execute(state, line).state;
  return state;
}

export const createGameStore = (files?: FileMap, setup?: string[], locale: Locale = 'en') =>
  create<GameState>()((set, get) => ({
    repo: startState(files, setup),
    entries: [],
    lastEvents: [],
    commandCount: 0,
    past: [],
    nextId: 0,
    run: (line) => {
      const { repo, entries, past, nextId, commandCount } = get();
      if (line.trim() === '') return;
      const result = execute(repo, line, { locale });
      const cleared = result.events.some((e) => e.type === 'terminal-cleared');
      const changed =
        result.state !== repo && JSON.stringify(result.state) !== JSON.stringify(repo);
      set({
        repo: result.state,
        lastEvents: result.events,
        commandCount: commandCount + 1,
        past: changed ? [...past, repo].slice(-MAX_UNDO) : past,
        nextId: nextId + 1,
        entries: cleared ? [] : [...entries, { id: nextId, command: line, output: result.output }],
      });
    },
    undo: () => {
      const { past, entries, nextId } = get();
      const previous = past[past.length - 1];
      if (!previous) return;
      set({
        repo: previous,
        past: past.slice(0, -1),
        lastEvents: [],
        nextId: nextId + 1,
        entries: [
          ...entries,
          {
            id: nextId,
            command: '(undo)',
            output: [
              {
                kind: 'tip',
                text:
                  locale === 'ka' ? 'ერთი ბრძანებით უკან დაბრუნდი.' : 'Stepped back one command.',
              },
            ],
          },
        ],
      });
    },
    reset: (resetFiles = files, resetSetup = setup) =>
      set({
        repo: startState(resetFiles, resetSetup),
        entries: [],
        lastEvents: [],
        commandCount: 0,
        past: [],
      }),
    restore: ({ repo, entries, commandCount }) =>
      set({
        repo,
        entries,
        commandCount,
        lastEvents: [],
        past: [],
        nextId: entries.reduce((max, e) => Math.max(max, e.id + 1), get().nextId),
      }),
  }));

export type GameStore = ReturnType<typeof createGameStore>;
