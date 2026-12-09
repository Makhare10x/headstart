'use client';

import { complete } from '@headstart/terminal';
import { Terminal } from '@headstart/terminal';
import { checkGoals, type Level } from '@headstart/levels';
import Link from 'next/link';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { useStore } from 'zustand';
import { createGameStore } from '@/lib/game-store';
import { buildScene } from '@/lib/scene';
import { Visualizer, type ViewMode } from '@/components/visualizer/Visualizer';

type Tab = 'goal' | 'graph' | 'terminal';

const WIDE = '(min-width: 768px)';
const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** Only one layout is mounted, so phones never create a hidden second 3D canvas. */
function useWideScreen(): boolean {
  return useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}

const SANDBOX_FILES = { 'recipe.txt': 'Khachapuri\n- cheese\n- dough\n' };
const CHIPS = [
  'git init',
  'git status',
  'git add .',
  'git commit -m ""',
  'git log --oneline',
  'ls',
];

export function GameScreen({ level }: { level?: Level }) {
  const [store] = useState(() =>
    level ? createGameStore(level.start.files, level.start.setup) : createGameStore(SANDBOX_FILES),
  );
  const repo = useStore(store, (s) => s.repo);
  const entries = useStore(store, (s) => s.entries);
  const canUndo = useStore(store, (s) => s.past.length > 0);
  const commandCount = useStore(store, (s) => s.commandCount);
  const { run, undo, reset } = store.getState();

  const [tab, setTab] = useState<Tab>('terminal');
  const [mode, setMode] = useState<ViewMode>('auto');
  const [hintsShown, setHintsShown] = useState(0);
  const wide = useWideScreen();

  const scene = useMemo(() => buildScene(repo), [repo]);
  const results = level ? checkGoals(repo, level.goals) : [];
  const solved = level !== undefined && results.every(Boolean);

  // On phones, show the graph after a command changes the repository, so the animation is seen.
  function submit(line: string) {
    run(line);
    const events = store.getState().lastEvents;
    const visible = events.some((e) => e.type !== 'history-shown' && e.type !== 'terminal-cleared');
    if (visible && !wide) setTab('graph');
  }

  const goalPanel = (
    <div className="flex flex-col gap-4 p-4">
      <div>
        <p className="font-mono text-xs text-text-secondary">
          {level ? `Level ${level.id}` : 'Free play'}
        </p>
        <h2 className="font-ui text-xl font-semibold uppercase">
          {level ? level.title : 'Sandbox'}
        </h2>
      </div>
      {level ? (
        <>
          <p className="text-sm text-text-soft">
            <span className="font-ui text-brand-hot uppercase">Hedi: </span>
            {solved ? level.story.outro : level.story.intro}
          </p>
          <p className="text-sm">{level.goal}</p>
          <ul className="flex flex-col gap-1.5" aria-label="Goals">
            {level.goals.map((goal, i) => (
              <li key={goal.label} className="flex gap-2 text-sm">
                <span
                  aria-hidden
                  className={results[i] ? 'text-neon-green' : 'text-text-secondary'}
                >
                  {results[i] ? '■' : '□'}
                </span>
                <span className={results[i] ? 'text-text-primary' : 'text-text-soft'}>
                  {goal.label}
                  <span className="sr-only">{results[i] ? ' (done)' : ' (not done yet)'}</span>
                </span>
              </li>
            ))}
          </ul>
          {solved && (
            <p
              role="status"
              className="rounded-sm bg-brand-red p-3 font-ui text-sm uppercase shadow-hard"
            >
              Level complete in {commandCount} command{commandCount === 1 ? '' : 's'} (par{' '}
              {level.par})
            </p>
          )}
          <div className="flex flex-col gap-2">
            {level.hints.slice(0, hintsShown).map((hint) => (
              <p key={hint} className="rounded-sm bg-bg-300 p-2 text-sm text-yellow">
                {hint}
              </p>
            ))}
            {hintsShown < level.hints.length && !solved && (
              <button
                type="button"
                onClick={() => setHintsShown((n) => n + 1)}
                className="self-start font-ui text-xs text-text-secondary uppercase hover:text-text-primary"
              >
                {hintsShown === 0 ? 'Show a hint' : 'Another hint'}
              </button>
            )}
          </div>
        </>
      ) : (
        <p className="text-sm text-text-soft">
          Try anything. Start with <code className="font-mono text-neon-green">git init</code>,
          create files with{' '}
          <code className="font-mono text-neon-green">echo &quot;text&quot; &gt; file.txt</code>,
          and watch the picture change.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          className="rounded-sm bg-bg-300 px-3 py-1.5 font-ui text-xs uppercase disabled:opacity-40"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={() => {
            reset();
            setHintsShown(0);
          }}
          className="rounded-sm bg-bg-300 px-3 py-1.5 font-ui text-xs uppercase"
        >
          Reset
        </button>
      </div>
      <fieldset className="flex items-center gap-2 text-xs">
        <legend className="sr-only">View</legend>
        <span className="font-ui text-text-secondary uppercase">View</span>
        {(['auto', '3d', '2d'] as const).map((m) => (
          <label key={m} className="cursor-pointer">
            <input
              type="radio"
              name="view"
              value={m}
              checked={mode === m}
              onChange={() => setMode(m)}
              className="peer sr-only"
            />
            <span className="rounded-sm px-2 py-1 font-ui uppercase peer-checked:bg-text-primary peer-checked:text-bg-000 peer-focus-visible:outline-2">
              {m}
            </span>
          </label>
        ))}
      </fieldset>
    </div>
  );

  const terminal = (
    <Terminal
      entries={entries}
      onSubmit={submit}
      complete={(line) => complete(repo, line)}
      chips={CHIPS}
      placeholder="Type help to see the commands."
      className="h-full"
    />
  );

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-bg-200 px-4 py-2">
        <Link href="/" className="font-ui text-lg font-semibold uppercase">
          <span className="text-brand-hot">HEAD</span>start
        </Link>
        <nav className="flex gap-4 font-ui text-xs text-text-secondary uppercase">
          <Link href="/levels" className="hover:text-text-primary">
            Levels
          </Link>
          <Link href="/play" className="hover:text-text-primary">
            Sandbox
          </Link>
        </nav>
      </header>

      {/* Phones: one panel at a time, chosen with tabs. */}
      {!wide && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            role="tablist"
            aria-label="Game panels"
            className="grid grid-cols-3 border-b border-bg-200"
          >
            {(['goal', 'graph', 'terminal'] as const).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`py-2 font-ui text-xs uppercase ${tab === t ? 'bg-bg-200 text-text-primary' : 'text-text-secondary'}`}
              >
                {t}
                {t === 'goal' && solved ? ' ✓' : ''}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto">
            {tab === 'goal' && goalPanel}
            {tab === 'graph' && (
              <div className="relative h-full">
                <Visualizer scene={scene} mode={mode} />
                <button
                  type="button"
                  onClick={() => setTab('terminal')}
                  className="absolute right-3 bottom-3 rounded-sm bg-brand-red px-4 py-2 font-ui text-xs uppercase shadow-hard"
                >
                  Back to terminal
                </button>
              </div>
            )}
            {tab === 'terminal' && terminal}
          </div>
        </div>
      )}

      {/* Tablets and desktops: goal panel, big graph, terminal below. */}
      {wide && (
        <div className="grid min-h-0 flex-1 grid-cols-[280px_1fr] grid-rows-[1fr_minmax(220px,38%)] lg:grid-cols-[320px_1fr]">
          <aside className="row-span-2 overflow-y-auto border-r border-bg-200">{goalPanel}</aside>
          <section aria-label="Repository picture" className="min-h-0 bg-bg-000">
            <Visualizer scene={scene} mode={mode} />
          </section>
          <div className="min-h-0 border-t border-bg-200">{terminal}</div>
        </div>
      )}
    </div>
  );
}
