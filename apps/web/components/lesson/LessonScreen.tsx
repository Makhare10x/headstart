'use client';

import type { Lesson } from '@headstart/levels';
import { Terminal } from '@headstart/terminal';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useReducer, useState } from 'react';
import { useStore } from 'zustand';
import { FileTree } from '@/components/files/FileTree';
import type { DocLink, LevelPath } from '@/components/game/GameScreen';
import { Question, StopLink, StoryDone } from '@/components/story/StoryScreen';
import { Hedi } from '@/components/ui/Hedi';
import { ArrowIcon } from '@/components/ui/Icons';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { Logo } from '@/components/ui/Logo';
import { CommitGraph } from '@/components/visualizer/CommitGraph';
import { createGameStore } from '@/lib/game-store';
import {
  initialLesson,
  type LessonAction,
  type LessonState,
  lessonReducer,
  pendingCommand,
  questionOpen,
  stepDone,
} from '@/lib/lesson';
import { isUnlocked, saveResult } from '@/lib/progress';
import { buildScene, copyOrigins, describeEvents, describeScene } from '@/lib/scene';
import { useProgress } from '@/lib/use-progress';

/**
 * A lesson: Hedi explains a topic step by step, and the learner taps Run to try each command
 * on a real repository. The graph, the files and the terminal are the same ones the levels use,
 * so what they see here is exactly what their own commands will do.
 */
export function LessonScreen({
  lesson,
  path,
  docs = [],
}: {
  lesson: Lesson;
  path: LevelPath;
  /** Concept pages that explain this topic further. */
  docs?: DocLink[];
}) {
  const locale = useLocale();
  const tr = useTranslations();
  const t = useTranslations('lesson');
  const tEvents = useTranslations('events');
  const tScene = useTranslations('scene');
  const [state, dispatch] = useReducer(
    (s: LessonState, a: LessonAction) => lessonReducer(lesson, s, a),
    undefined,
    initialLesson,
  );
  const [store] = useState(() =>
    createGameStore(lesson.start.files, lesson.start.setup, locale === 'ka' ? 'ka' : 'en'),
  );
  const repo = useStore(store, (s) => s.repo);
  const entries = useStore(store, (s) => s.entries);
  const lastEvents = useStore(store, (s) => s.lastEvents);
  const eventId = useStore(store, (s) => s.nextId);
  const scene = useMemo(() => buildScene(repo), [repo]);
  const caption = describeEvents(lastEvents, tEvents);
  const origins = useMemo(() => copyOrigins(lastEvents), [lastEvents]);

  const step = lesson.steps[state.step] ?? lesson.steps[0]!;
  const command = pendingCommand(lesson, state);
  const done = stepDone(lesson, state);
  const last = state.step === lesson.steps.length - 1;
  const progress = useProgress();
  const nextOpen = path.next ? isUnlocked(progress, path.ids, path.next.id) : false;
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (!state.finished) return;
    saveResult(lesson.id, { stars: 3, best: 0 });
    setCelebrate(true);
  }, [state.finished, lesson.id]);

  function run() {
    if (!command) return;
    store.getState().run(command);
    dispatch({ type: 'run' });
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {celebrate && (
          <StoryDone
            outro={lesson.outro}
            text={t('doneText')}
            next={
              path.next && {
                href: `/${locale}/level/${path.next.id}`,
                label: t('tryIt', { id: path.next.id, title: path.next.title }),
              }
            }
            mapHref={`/${locale}/levels`}
            onClose={() => setCelebrate(false)}
          />
        )}
      </AnimatePresence>
      <div className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between gap-3 px-4 pt-3 pb-1">
          <Logo href={`/${locale}`} />
          <nav className="flex items-center gap-2">
            <Link href={`/${locale}/levels`} className="hs-btn px-3 py-1.5 text-xs">
              {tr('nav.levels')}
            </Link>
            <Link
              href={`/${locale}/docs`}
              className="hs-btn hidden px-3 py-1.5 text-xs sm:inline-flex"
            >
              {tr('nav.docs')}
            </Link>
            <LanguageSwitch />
          </nav>
        </header>

        <main className="mx-auto grid w-full max-w-[1200px] flex-1 content-start gap-4 p-3 sm:p-4 md:grid-cols-[minmax(300px,380px)_1fr] md:items-start">
          <section
            aria-labelledby="lesson-title"
            className="hs-card flex flex-col gap-4 p-5 md:sticky md:top-4"
          >
            <div>
              <nav aria-label={tr('game.levelNav')} className="flex items-center gap-2">
                <StopLink
                  to={path.prev && `/${locale}/level/${path.prev.id}`}
                  label={
                    path.prev && tr('game.prevLevel', { id: path.prev.id, title: path.prev.title })
                  }
                  dir="left"
                />
                <p className="font-mono text-xs text-muted">{t('stop', { id: lesson.id })}</p>
                <StopLink
                  to={path.next && nextOpen ? `/${locale}/level/${path.next.id}` : undefined}
                  label={
                    path.next &&
                    tr('game.nextLevelOf', { id: path.next.id, title: path.next.title })
                  }
                  dir="right"
                />
              </nav>
              <h1 id="lesson-title" className="font-ui text-xl font-semibold uppercase">
                {lesson.title}
              </h1>
            </div>

            <ol className="flex gap-1.5" aria-hidden>
              {lesson.steps.map((s, i) => (
                <li
                  key={s.say}
                  className={`h-2 flex-1 rounded-full border-2 border-ink transition-colors ${i < state.step || state.finished ? 'bg-ink' : i === state.step ? 'bg-brand' : 'bg-card'}`}
                />
              ))}
            </ol>
            <p className="sr-only">
              {t('step', { n: state.step + 1, total: lesson.steps.length })}
            </p>

            <div className="flex items-start gap-3">
              <Hedi className="mt-1 h-14 w-12 shrink-0" />
              <div className="relative min-w-0 flex-1 rounded-md border-2 border-ink bg-yellow-soft p-3 text-sm">
                <span className="font-ui text-xs font-semibold text-brand uppercase">
                  {tr('game.hediSays')}
                </span>
                <p className="sr-only" aria-live="polite">
                  {step.say}
                </p>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={state.step}
                    aria-hidden
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="text-ink-soft"
                  >
                    {step.say}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>

            {step.run && (
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  disabled={!command}
                  onClick={run}
                  aria-label={t('runLabel', { command: step.run })}
                  className={`hs-btn flex items-center justify-between gap-3 px-3 py-2.5 text-left ${command ? 'hs-btn-primary' : ''}`}
                >
                  <code className="min-w-0 truncate font-mono text-sm normal-case">
                    $ {step.run}
                  </code>
                  <span className="shrink-0 font-ui text-xs font-semibold uppercase">
                    {command ? `▶ ${t('run')}` : `✓ ${t('ran')}`}
                  </span>
                </button>
                {command && <p className="text-xs text-muted">{t('tapToRun')}</p>}
              </div>
            )}

            {step.question && questionOpen(lesson, state) && (
              <Question
                key={state.step}
                question={step.question}
                picked={state.picked}
                onPick={(option) => dispatch({ type: 'answer', option })}
                title={t('check')}
              />
            )}

            <button
              type="button"
              disabled={!done}
              onClick={() => (state.finished ? setCelebrate(true) : dispatch({ type: 'next' }))}
              className="hs-btn hs-btn-primary self-end px-6 py-2.5 text-sm"
            >
              {last ? t('finish') : t('next')}
              <ArrowIcon dir="right" className="h-4 w-4" />
            </button>

            {docs.length > 0 && (
              <div className="flex flex-col gap-1.5 border-t-2 border-dashed border-ink/20 pt-3">
                <p className="font-ui text-xs font-semibold text-muted uppercase">
                  {tr('game.learnMore')}
                </p>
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
          </section>

          <section aria-label={t('scene')} className="flex min-w-0 flex-col gap-4">
            <div className="hs-card flex min-w-0 flex-col overflow-hidden">
              <h2 className="flex items-center gap-2 border-b-2 border-ink bg-sunken px-4 py-2 font-ui text-xs font-semibold uppercase">
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 rounded-full border-2 border-ink bg-brand"
                />
                {t('graph')}
              </h2>
              <p className="sr-only" aria-live="polite">
                {describeScene(scene, tScene)}
              </p>
              <div className="flex h-10 shrink-0 items-center overflow-hidden border-b-2 border-dashed border-line-soft bg-card px-3">
                <AnimatePresence mode="wait" initial={false}>
                  {caption && (
                    <motion.p
                      key={eventId}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      className="truncate text-sm"
                    >
                      {caption}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
              <div aria-hidden className="hs-dots h-[260px] sm:h-[300px]">
                <CommitGraph scene={scene} origins={origins} />
              </div>
            </div>

            <div className="grid min-w-0 gap-4 lg:grid-cols-2">
              <div className="hs-card flex min-w-0 flex-col overflow-hidden">
                <h2 className="border-b-2 border-ink bg-sunken px-4 py-2 font-ui text-xs font-semibold uppercase">
                  {t('files')}
                </h2>
                <div className="p-4">
                  <FileTree
                    files={scene.files}
                    initialized={scene.initialized}
                    stash={scene.stash}
                    contents={repo.worktree}
                  />
                </div>
              </div>
              <Terminal
                entries={entries}
                onSubmit={() => {}}
                readOnly
                placeholder={t('emptyTerminal')}
                labels={{ terminal: t('terminal') }}
                className="min-h-[220px] lg:max-h-[420px]"
              />
            </div>
          </section>
        </main>
      </div>
    </MotionConfig>
  );
}
