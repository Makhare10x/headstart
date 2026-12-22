'use client';

import { checkGoals, findMistake, type Level } from '@headstart/levels';
import { complete, Terminal } from '@headstart/terminal';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useStore } from 'zustand';
import { FileTree } from '@/components/files/FileTree';
import { ArrowIcon, StarRow } from '@/components/ui/Icons';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { Logo } from '@/components/ui/Logo';
import { CommitGraph } from '@/components/visualizer/CommitGraph';
import { createGameStore, startState } from '@/lib/game-store';
import { goalPreview } from '@/lib/goal-preview';
import { nextGuided } from '@/lib/guide';
import {
  clearSession,
  isUnlocked,
  loadSession,
  saveResult,
  saveSession,
  sessionKey,
  starsFor,
} from '@/lib/progress';
import { buildScene, copyOrigins, describeEvents, describeScene } from '@/lib/scene';
import { useProgress } from '@/lib/use-progress';

type Tab = 'goal' | 'files' | 'graph' | 'terminal';

const WIDE = '(min-width: 768px)';
const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** Only one layout is mounted, so phones never render the panels twice. */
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
  'git diff',
  'git add .',
  'git commit -m ""',
  'git log --oneline',
  'git restore ',
  'git branch ',
  'git switch ',
  'ls',
  'cat ',
  'echo ',
];

/** The sandbox adds file commands, so there is always something new to commit. */
const SANDBOX_CHIPS = [
  'git status',
  'git diff',
  'git add .',
  'git commit -m ""',
  'echo "Hello" > notes.txt',
  'echo "More" >> notes.txt',
  'touch ',
  'rm ',
  'git switch -c ',
  'git log --oneline',
];

const GRAPH_EVENTS = new Set([
  'repo-initialized',
  'commit-created',
  'branch-created',
  'branch-deleted',
  'head-moved',
]);

function Panel({
  title,
  children,
  className = '',
  bodyClassName = 'p-4',
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      aria-label={title}
      className={`hs-card flex min-h-0 flex-col overflow-hidden ${className}`}
    >
      <h2 className="flex items-center gap-2 border-b-2 border-ink bg-sunken px-4 py-2 font-ui text-xs font-semibold uppercase">
        <span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-ink bg-brand" />
        {title}
      </h2>
      <div className={`min-h-0 flex-1 overflow-y-auto ${bodyClassName}`}>{children}</div>
    </section>
  );
}

/** A concept page that explains what a level practises. */
export interface DocLink {
  slug: string;
  title: string;
}

/** Where a level sits on the road: every level id in order, and its neighbours. */
export interface LevelPath {
  ids: string[];
  prev?: { id: string; title: string };
  next?: { id: string; title: string };
}

export function GameScreen({
  level,
  docs = [],
  path,
}: {
  level?: Level;
  docs?: DocLink[];
  path?: LevelPath;
}) {
  const locale = useLocale();
  const tr = useTranslations();
  const tEvents = useTranslations('events');
  const tScene = useTranslations('scene');
  const [store] = useState(() =>
    level
      ? createGameStore(level.start.files, level.start.setup, locale)
      : createGameStore(SANDBOX_FILES, [], locale),
  );
  const repo = useStore(store, (s) => s.repo);
  const entries = useStore(store, (s) => s.entries);
  const canUndo = useStore(store, (s) => s.past.length > 0);
  const commandCount = useStore(store, (s) => s.commandCount);
  const lastEvents = useStore(store, (s) => s.lastEvents);
  const eventId = useStore(store, (s) => s.nextId);
  const { run, undo, reset } = store.getState();

  const t = useTranslations('game');
  const [tab, setTab] = useState<Tab>('terminal');
  const [hintsShown, setHintsShown] = useState(0);
  const wide = useWideScreen();

  const scene = useMemo(() => buildScene(repo), [repo]);
  const caption = describeEvents(lastEvents, tEvents);
  // Cherry-picked and rebased commits fly in from the commit they copy.
  const origins = useMemo(() => copyOrigins(lastEvents), [lastEvents]);
  const results = level ? checkGoals(repo, level.goals) : [];
  const solved = level !== undefined && results.every(Boolean);
  // Hedi explains a common slip, like `git add .` staging a file that had to stay out.
  const atStart = useMemo(
    () => (level ? checkGoals(startState(level.start.files, level.start.setup), level.goals) : []),
    [level],
  );
  const mistake = level && !solved ? findMistake(level.mistakes, atStart, results) : undefined;
  const goal = useMemo(() => (level ? goalPreview(level) : null), [level]);
  const stars = level ? starsFor(commandCount, level.par, hintsShown) : 1;
  // A guided level shows the next command of its solution, until the learner has typed them all.
  const guided =
    level?.guided && !solved
      ? nextGuided(
          level.solution,
          entries.map((e) => e.command),
        )
      : null;
  const progress = useProgress();
  const nextOpen = path?.next ? isUnlocked(progress, path.ids, path.next.id) : false;
  const [celebrate, setCelebrate] = useState(false);

  // Pick up where the learner left off, then keep saving as they play.
  const key = sessionKey(level?.id ?? 'sandbox');
  const [loaded, setLoaded] = useState(false);
  const wasSolved = useRef(false);
  useEffect(() => {
    const saved = loadSession(key);
    if (saved) {
      store.getState().restore(saved);
      setHintsShown(saved.hintsShown);
      wasSolved.current = level ? checkGoals(saved.repo, level.goals).every(Boolean) : false;
    }
    setLoaded(true);
  }, [key, store, level]);

  useEffect(() => {
    if (!loaded) return;
    if (entries.length === 0 && commandCount === 0 && hintsShown === 0) clearSession(key);
    else saveSession(key, { repo, entries, commandCount, hintsShown });
  }, [loaded, key, repo, entries, commandCount, hintsShown]);

  // Solving a level saves its stars and opens the way to the next one.
  useEffect(() => {
    if (!loaded || !level) return;
    if (solved && !wasSolved.current) {
      saveResult(level.id, { stars, best: commandCount });
      setCelebrate(true);
    }
    wasSolved.current = solved;
  }, [loaded, level, solved, stars, commandCount]);

  // On phones, jump to the panel where the change shows, so the animation is seen.
  function submit(line: string) {
    run(line);
    if (wide) return;
    const events = store.getState().lastEvents;
    if (events.some((e) => GRAPH_EVENTS.has(e.type))) setTab('graph');
    else if (events.some((e) => e.type.startsWith('file-'))) setTab('files');
  }

  const goalPanel = (
    <div className="flex flex-col gap-4">
      <div>
        {level && path ? (
          <nav aria-label={t('levelNav')} className="flex items-center gap-2">
            <NeighbourLink
              to={path.prev && `/${locale}/level/${path.prev.id}`}
              label={path.prev && t('prevLevel', { id: path.prev.id, title: path.prev.title })}
              dir="left"
            />
            <p className="font-mono text-xs text-muted">{t('level', { id: level.id })}</p>
            <NeighbourLink
              to={path.next && nextOpen ? `/${locale}/level/${path.next.id}` : undefined}
              label={path.next && t('nextLevelOf', { id: path.next.id, title: path.next.title })}
              dir="right"
            />
          </nav>
        ) : (
          <p className="font-mono text-xs text-muted">
            {level ? t('level', { id: level.id }) : t('freePlay')}
          </p>
        )}
        <h1 className="font-ui text-xl font-semibold uppercase">
          {level ? level.title : t('sandboxTitle')}
        </h1>
      </div>
      {level ? (
        <>
          <div
            className={`relative rounded-md border-2 border-ink p-3 text-sm transition-colors ${mistake ? 'bg-brand-soft' : 'bg-yellow-soft'}`}
          >
            <span className="font-ui text-xs font-semibold text-brand uppercase">
              {t('hediSays')}
            </span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={solved ? 'outro' : mistake ? 'mistake' : 'intro'}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="text-ink-soft"
              >
                {solved ? level.story.outro : (mistake?.text ?? level.story.intro)}
              </motion.p>
            </AnimatePresence>
          </div>
          <p className="text-sm font-medium">{level.goal}</p>
          <ul className="flex flex-col gap-2" aria-label={t('goals')}>
            {level.goals.map((goal, i) => (
              <li key={goal.label} className="flex items-start gap-2 text-sm">
                <motion.span
                  aria-hidden
                  animate={
                    results[i]
                      ? { scale: [1, 1.35, 1], backgroundColor: '#1fa35a' }
                      : { scale: 1, backgroundColor: '#ffffff' }
                  }
                  transition={{ duration: 0.35 }}
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border-2 border-ink text-[11px] font-bold text-white"
                >
                  {results[i] ? '✓' : ''}
                </motion.span>
                <span className={results[i] ? 'text-ink' : 'text-ink-soft'}>
                  {goal.label}
                  <span className="sr-only">{` ${results[i] ? t('done') : t('notDone')}`}</span>
                </span>
              </li>
            ))}
          </ul>
          {goal && !solved && (
            <figure className="flex flex-col gap-1.5">
              <figcaption className="flex flex-col">
                <span className="font-ui text-xs font-semibold text-muted uppercase">
                  {t('goalPicture')}
                </span>
                <span className="text-xs text-ink-soft">{t('goalPictureText')}</span>
              </figcaption>
              <div className="hs-dots h-32 overflow-hidden rounded-md border-2 border-dashed border-ink/30 bg-card/70 p-1 opacity-90">
                <CommitGraph scene={goal.scene} pending={goal.pending} fit />
              </div>
            </figure>
          )}
          <AnimatePresence>
            {solved && (
              <motion.div
                role="status"
                initial={{ opacity: 0, scale: 0.85, rotate: -2 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                className="flex flex-col gap-2 rounded-md border-2 border-ink bg-brand p-3 font-ui text-sm text-white uppercase shadow-pop"
              >
                <StarRow count={stars} className="h-5 w-5" />
                <span className="sr-only">{t('starsEarned', { n: stars })}</span>
                {t('complete', {
                  count: commandCount,
                  par: level.par,
                })}
                <Link
                  href={path?.next ? `/${locale}/level/${path.next.id}` : `/${locale}/levels`}
                  className="hs-btn self-start px-4 py-2 text-xs"
                >
                  {path?.next ? t('nextLevel') : t('backToMap')}
                  <ArrowIcon dir="right" className="h-4 w-4" />
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
          {level.guided && !solved && (
            <div className="flex flex-col gap-1.5 rounded-md border-2 border-ink bg-green-soft p-3">
              <p className="font-ui text-xs font-semibold text-green uppercase">
                {t('guidedTitle')}
              </p>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={guided ?? 'done'}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  {guided ? (
                    <>
                      <p className="text-xs text-ink-soft">{t('guidedText')}</p>
                      <code className="mt-1.5 block rounded-sm border-2 border-ink bg-card px-2 py-1 font-mono text-sm break-all">
                        $ {guided}
                      </code>
                    </>
                  ) : (
                    <p className="text-sm">{t('guidedDone')}</p>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {level.hints.slice(0, hintsShown).map((hint) => (
                <motion.p
                  key={hint}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden rounded-md border-2 border-dashed border-ink/30 bg-sky-soft px-3 py-2 text-sm"
                >
                  {hint}
                </motion.p>
              ))}
            </AnimatePresence>
            {hintsShown < level.hints.length && !solved && (
              <button
                type="button"
                onClick={() => setHintsShown((n) => n + 1)}
                className="self-start font-ui text-xs text-brand uppercase hover:underline"
              >
                {hintsShown === 0 ? t('showHint') : t('anotherHint')}
              </button>
            )}
          </div>
          {docs.length > 0 && (
            <div className="flex flex-col gap-1.5 border-t-2 border-dashed border-ink/20 pt-3">
              <p className="font-ui text-xs font-semibold text-muted uppercase">{t('learnMore')}</p>
              <ul className="flex flex-wrap gap-2">
                {docs.map((doc) => (
                  <li key={doc.slug}>
                    <Link
                      href={`/${locale}/docs/${doc.slug}`}
                      className="inline-block rounded-sm border-2 border-ink bg-teal-soft px-2 py-0.5 text-xs font-medium hover:bg-teal hover:text-white"
                    >
                      {doc.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-ink-soft">
          {t.rich('sandboxIntro', {
            init: () => <code className="rounded bg-sunken px-1 font-mono">git init</code>,
            newFile: () => <span className="font-semibold">{t('newFileButton')}</span>,
            echo: () => (
              <code className="rounded bg-sunken px-1 font-mono">
                echo &quot;text&quot; &gt; a.txt
              </code>
            ),
            branch: () => (
              <code className="rounded bg-sunken px-1 font-mono">git switch -c idea</code>
            ),
          })}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          className="hs-btn px-3 py-1.5 text-xs"
        >
          {t('undo')}
        </button>
        <button
          type="button"
          onClick={() => {
            reset();
            setHintsShown(0);
          }}
          className="hs-btn px-3 py-1.5 text-xs"
        >
          {t('reset')}
        </button>
      </div>
    </div>
  );

  const files = (
    <FileTree
      files={scene.files}
      initialized={scene.initialized}
      stash={scene.stash}
      contents={repo.worktree}
      onRun={level ? undefined : submit}
    />
  );

  const graph = (
    <div className="flex h-full flex-col">
      <p className="sr-only" aria-live="polite">
        {describeScene(scene, tScene)}
      </p>
      {/* What just happened: its own strip, so it never covers the graph. */}
      <div className="flex h-10 shrink-0 items-center overflow-hidden border-b-2 border-dashed border-line-soft bg-card px-3">
        <AnimatePresence mode="wait" initial={false}>
          {caption ? (
            <motion.p
              key={eventId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="flex min-w-0 items-center gap-2 text-sm"
            >
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-brand" />
              <span className="truncate font-medium">{caption}</span>
            </motion.p>
          ) : (
            <motion.p
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="truncate text-sm text-muted"
            >
              {t('idle')}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <div aria-hidden className="hs-dots min-h-0 flex-1">
        <CommitGraph scene={scene} origins={origins} />
      </div>
    </div>
  );

  const terminal = (
    <Terminal
      entries={entries}
      onSubmit={submit}
      complete={(line) => complete(repo, line)}
      chips={
        level ? (guided ? [guided, ...CHIPS.filter((c) => c !== guided)] : CHIPS) : SANDBOX_CHIPS
      }
      placeholder={t('terminalPlaceholder')}
      labels={{ terminal: t('terminal'), input: t('terminalInput'), hash: t('terminalHash') }}
      className="h-full"
    />
  );

  const terminalPanel = (className = '') => (
    <div
      className={`flex min-h-0 flex-col overflow-hidden rounded-lg border-2 border-ink shadow-pop ${className}`}
    >
      <div aria-hidden className="flex items-center gap-1.5 bg-term-raised px-4 py-2">
        <span className="h-3 w-3 rounded-full bg-brand" />
        <span className="h-3 w-3 rounded-full bg-yellow" />
        <span className="h-3 w-3 rounded-full bg-green" />
        <span className="ml-2 font-mono text-xs text-term-muted">learner@headstart: ~/project</span>
      </div>
      <AnimatePresence initial={false}>
        {mistake && (
          <motion.div
            role="status"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 34 }}
            className="shrink-0 overflow-hidden border-b-2 border-ink bg-yellow-soft"
          >
            <div className="flex items-start gap-3 px-4 py-2 text-sm">
              <p className="min-w-0 flex-1">
                <span className="mr-1.5 font-ui text-xs font-semibold text-brand uppercase">
                  {t('hediSays')}
                </span>
                {mistake.text}
              </p>
              {canUndo && (
                <button type="button" onClick={undo} className="hs-btn shrink-0 px-3 py-1 text-xs">
                  {t('undo')}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="min-h-0 flex-1">{terminal}</div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {celebrate && level && (
          <Celebration
            stars={stars}
            commandCount={commandCount}
            par={level.par}
            hintsShown={hintsShown}
            outro={level.story.outro}
            next={path?.next && { href: `/${locale}/level/${path.next.id}`, ...path.next }}
            mapHref={`/${locale}/levels`}
            onClose={() => setCelebrate(false)}
          />
        )}
      </AnimatePresence>
      <div className="flex h-dvh flex-col">
        <header className="flex items-center justify-between gap-3 px-4 pt-3 pb-1">
          <Logo href={`/${locale}`} />
          <nav className="flex items-center gap-2">
            <Link href={`/${locale}/levels`} className="hs-btn px-3 py-1.5 text-xs">
              {tr('nav.levels')}
            </Link>
            <Link
              href={`/${locale}/play`}
              className="hs-btn hidden px-3 py-1.5 text-xs sm:inline-flex"
            >
              {tr('nav.sandbox')}
            </Link>
            <Link
              href={`/${locale}/docs`}
              className="hs-btn hidden px-3 py-1.5 text-xs sm:inline-flex"
            >
              {tr('nav.docs')}
            </Link>
            <Link
              href={`/${locale}/commands`}
              className="hs-btn hidden px-3 py-1.5 text-xs md:inline-flex"
            >
              {tr('nav.commands')}
            </Link>
            <LanguageSwitch />
          </nav>
        </header>

        {/* Phones: one panel at a time, chosen with tabs. */}
        {!wide && (
          <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
            <div
              role="tablist"
              aria-label={t('panels')}
              className="grid grid-cols-4 gap-1 rounded-md border-2 border-ink bg-card p-1"
            >
              {(['goal', 'files', 'graph', 'terminal'] as const).map((name) => (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  aria-selected={tab === name}
                  onClick={() => setTab(name)}
                  className="relative rounded-sm py-1.5 font-ui text-[11px] font-semibold uppercase"
                >
                  {tab === name && (
                    <motion.span
                      layoutId="tab-pill"
                      className="absolute inset-0 rounded-sm bg-ink"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span className={`relative ${tab === name ? 'text-white' : 'text-ink-soft'}`}>
                    {t(`tabs.${name}` as const)}
                    {name === 'goal' && solved ? ' ✓' : ''}
                  </span>
                </button>
              ))}
            </div>
            <div role="tabpanel" className="flex min-h-0 flex-1 flex-col">
              {tab === 'goal' && <Panel title={t('goalPanel')}>{goalPanel}</Panel>}
              {tab === 'files' && <Panel title={t('filesPanel')}>{files}</Panel>}
              {tab === 'graph' && (
                <Panel title={t('graphPanel')} className="flex-1" bodyClassName="">
                  {graph}
                </Panel>
              )}
              {tab === 'terminal' && terminalPanel('flex-1')}
            </div>
          </div>
        )}

        {/* Tablets: goal and files on the left. Desktops: goal left, files right. */}
        {wide && (
          <div className="grid min-h-0 flex-1 grid-cols-[280px_1fr] gap-4 p-4 lg:grid-cols-[290px_1fr_290px]">
            <div className="flex min-h-0 flex-col gap-4">
              <Panel title={t('goalPanel')} className="lg:flex-1">
                {goalPanel}
              </Panel>
              <Panel title={t('filesPanel')} className="flex-1 lg:hidden">
                {files}
              </Panel>
            </div>
            <div className="grid min-h-0 grid-rows-[1fr_minmax(220px,40%)] gap-4">
              <Panel title={t('graphPanel')} bodyClassName="">
                {graph}
              </Panel>
              {terminalPanel()}
            </div>
            <Panel title={t('filesPanel')} className="hidden lg:flex">
              {files}
            </Panel>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}

function NeighbourLink({
  to,
  label,
  dir,
}: {
  to: string | undefined;
  label: string | undefined;
  dir: 'left' | 'right';
}) {
  const className =
    'flex h-6 w-6 items-center justify-center rounded-sm border-2 border-ink bg-card shadow-pop-sm';
  if (!label) return null;
  if (!to) {
    return (
      <span aria-disabled title={label} className={`${className} opacity-35`}>
        <ArrowIcon dir={dir} className="h-3.5 w-3.5" />
        <span className="sr-only">{label}</span>
      </span>
    );
  }
  return (
    <Link href={to} title={label} className={`${className} hover:bg-yellow-soft`}>
      <ArrowIcon dir={dir} className="h-3.5 w-3.5" />
      <span className="sr-only">{label}</span>
    </Link>
  );
}

/** The level-complete moment: stars pop in one by one, then the road leads on. */
function Celebration({
  stars,
  commandCount,
  par,
  hintsShown,
  outro,
  next,
  mapHref,
  onClose,
}: {
  stars: number;
  commandCount: number;
  par: number;
  hintsShown: number;
  outro: string;
  next?: { href: string; id: string; title: string };
  mapHref: string;
  onClose: () => void;
}) {
  const t = useTranslations('game');
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const rules = [
    { label: t('starSolved'), met: true },
    { label: t('starPar', { par }), met: commandCount <= par },
    { label: t('starNoHints'), met: hintsShown === 0 },
  ];

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="celebration-title"
        initial={{ scale: 0.8, y: 30, rotate: -2 }}
        animate={{ scale: 1, y: 0, rotate: 0 }}
        exit={{ scale: 0.9, y: 20, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        onClick={(event) => event.stopPropagation()}
        className="hs-card flex w-full max-w-sm flex-col items-center gap-4 p-6 text-center"
      >
        <h2 id="celebration-title" className="font-ui text-2xl font-semibold uppercase">
          {t('solvedTitle')}
        </h2>
        <div
          className="flex items-end gap-2"
          role="img"
          aria-label={t('starsEarned', { n: stars })}
        >
          {[1, 2, 3].map((n) => (
            <motion.svg
              key={n}
              viewBox="0 0 24 24"
              className={n === 2 ? 'h-16 w-16' : 'h-12 w-12'}
              initial={{ scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 12, delay: 0.2 + n * 0.22 }}
              aria-hidden
            >
              <path
                d="M12 2.8l2.75 5.6 6.15.9-4.45 4.33 1.05 6.12L12 16.87l-5.5 2.88 1.05-6.12L3.1 9.3l6.15-.9z"
                fill={n <= stars ? 'var(--color-yellow)' : 'var(--color-sunken)'}
                stroke="var(--color-ink)"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </motion.svg>
          ))}
        </div>
        <ul className="flex w-full flex-col gap-1.5 text-left text-sm">
          {rules.map((rule) => (
            <li key={rule.label} className="flex items-center gap-2">
              <span
                aria-hidden
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border-2 border-ink text-[11px] font-bold ${rule.met ? 'bg-green text-white' : 'bg-card'}`}
              >
                {rule.met ? '✓' : ''}
              </span>
              <span className={rule.met ? 'text-ink' : 'text-muted'}>
                {rule.label}
                <span className="sr-only">{` ${rule.met ? t('done') : t('notDone')}`}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="rounded-md border-2 border-ink bg-yellow-soft p-3 text-left text-sm text-ink-soft">
          <span className="block font-ui text-xs font-semibold text-brand uppercase">
            {t('hediSays')}
          </span>
          {outro}
        </p>
        {next ? (
          <Link
            href={next.href}
            autoFocus
            className="hs-btn hs-btn-primary w-full px-6 py-3 text-sm"
          >
            {t('nextLevelOf', { id: next.id, title: next.title })}
            <ArrowIcon dir="right" className="h-4 w-4" />
          </Link>
        ) : (
          <p className="text-sm font-medium">{t('lastLevel')}</p>
        )}
        <div className="flex w-full gap-2">
          <Link href={mapHref} className="hs-btn flex-1 px-3 py-2 text-xs">
            {t('backToMap')}
          </Link>
          <button type="button" onClick={onClose} className="hs-btn flex-1 px-3 py-2 text-xs">
            {t('stay')}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
