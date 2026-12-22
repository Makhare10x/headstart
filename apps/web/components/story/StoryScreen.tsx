'use client';

import type { Story } from '@headstart/levels';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useReducer, useState } from 'react';
import type { DocLink, LevelPath } from '@/components/game/GameScreen';
import { Hedi } from '@/components/ui/Hedi';
import { ArrowIcon } from '@/components/ui/Icons';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';
import { Logo } from '@/components/ui/Logo';
import { isUnlocked, saveResult } from '@/lib/progress';
import {
  canDo,
  hasChanges,
  initialStory,
  type StoryAction,
  type StoryState,
  stepDone,
  storyReducer,
} from '@/lib/story';
import { useProgress } from '@/lib/use-progress';

type StoryT = ReturnType<typeof useTranslations<'story'>>;

/** Made-up but real-looking snapshot details, so a snapshot feels like a commit. */
const HASHES = ['3f9a2c1', 'b71e04d', 'c58d6aa', '91d0e7f'];
const TIMES = ['10:02', '10:15', '10:31', '10:48'];
const SPRING = { type: 'spring', stiffness: 380, damping: 26 } as const;

/** A World 0 stop: Hedi tells a short story, and the learner taps the picture to play it. */
export function StoryScreen({
  story,
  path,
  nextWorld,
  docs = [],
}: {
  story: Story;
  path: LevelPath;
  /** Concept pages that explain this stop further. */
  docs?: DocLink[];
  /** The world after World 0, for the last stop's button. */
  nextWorld?: string;
}) {
  const locale = useLocale();
  const tr = useTranslations();
  const t = useTranslations('story');
  const [state, dispatch] = useReducer(
    (s: StoryState, a: StoryAction) => storyReducer(story, s, a),
    story,
    initialStory,
  );
  const step = story.steps[state.step] ?? story.steps[0]!;
  const done = stepDone(story, state);
  const last = state.step === story.steps.length - 1;
  const progress = useProgress();
  const nextOpen = path.next ? isUnlocked(progress, path.ids, path.next.id) : false;
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    if (!state.finished) return;
    saveResult(story.id, { stars: 3, best: 0 });
    setCelebrate(true);
  }, [state.finished, story.id]);

  const scene = {
    copies: <CopiesScene story={story} state={state} dispatch={dispatch} t={t} />,
    snapshots: <SnapshotsScene story={story} state={state} dispatch={dispatch} t={t} />,
    travel: <TravelScene story={story} state={state} dispatch={dispatch} t={t} />,
  }[story.scene];

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {celebrate && (
          <StoryDone
            outro={story.outro}
            next={
              path.next && {
                href: `/${locale}/level/${path.next.id}`,
                label:
                  path.next.id.startsWith('0.') || !nextWorld
                    ? t('nextStop', { id: path.next.id, title: path.next.title })
                    : t('worldOne', { title: nextWorld }),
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

        <main className="mx-auto grid w-full max-w-[1040px] flex-1 content-start gap-4 p-3 sm:p-4 md:grid-cols-[minmax(300px,380px)_1fr] md:items-start">
          <section aria-labelledby="story-title" className="hs-card flex flex-col gap-4 p-5">
            <div>
              <nav aria-label={tr('game.levelNav')} className="flex items-center gap-2">
                <StopLink
                  to={path.prev && `/${locale}/level/${path.prev.id}`}
                  label={
                    path.prev && tr('game.prevLevel', { id: path.prev.id, title: path.prev.title })
                  }
                  dir="left"
                />
                <p className="font-mono text-xs text-muted">{t('stop', { id: story.id })}</p>
                <StopLink
                  to={path.next && nextOpen ? `/${locale}/level/${path.next.id}` : undefined}
                  label={
                    path.next &&
                    tr('game.nextLevelOf', { id: path.next.id, title: path.next.title })
                  }
                  dir="right"
                />
              </nav>
              <h1 id="story-title" className="font-ui text-xl font-semibold uppercase">
                {story.title}
              </h1>
            </div>

            <ol className="flex gap-1.5" aria-hidden>
              {story.steps.map((s, i) => (
                <li
                  key={s.say}
                  className={`h-2 flex-1 rounded-full border-2 border-ink transition-colors ${i < state.step || state.finished ? 'bg-ink' : i === state.step ? 'bg-brand' : 'bg-card'}`}
                />
              ))}
            </ol>
            <p className="sr-only">{t('step', { n: state.step + 1, total: story.steps.length })}</p>

            <div className="flex items-start gap-3">
              <Hedi className="mt-1 h-14 w-12 shrink-0" />
              <div className="relative min-w-0 flex-1 rounded-md border-2 border-ink bg-yellow-soft p-3 text-sm">
                <span className="font-ui text-xs font-semibold text-brand uppercase">
                  {tr('game.hediSays')}
                </span>
                {/* A stable live region, so screen readers hear each new line once. */}
                <p className="sr-only" aria-live="polite">
                  {step.say}
                </p>
                {/* Every line sits in the same cell, invisible, so the bubble is always as tall
                    as the longest one and the picture below never jumps between steps. */}
                <div aria-hidden className="grid">
                  {story.steps.map((s) => (
                    <p key={s.say} className="invisible col-start-1 row-start-1">
                      {s.say}
                    </p>
                  ))}
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                      key={state.step}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="col-start-1 row-start-1 text-ink-soft"
                    >
                      {step.say}
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {step.question && (
              <Question
                key={state.step}
                question={step.question}
                picked={state.picked}
                onPick={(option) => dispatch({ type: 'answer', option })}
                title={t('check')}
              />
            )}

            {(step.action === 'next' || state.finished) && (
              <button
                type="button"
                disabled={!done}
                onClick={() => (state.finished ? setCelebrate(true) : dispatch({ type: 'next' }))}
                className="hs-btn hs-btn-primary self-end px-6 py-2.5 text-sm"
              >
                {last ? t('finish') : t('next')}
                <ArrowIcon dir="right" className="h-4 w-4" />
              </button>
            )}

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

          <section
            aria-label={t('scene')}
            className="hs-card flex min-w-0 flex-col overflow-hidden"
          >
            <h2 className="flex items-center gap-2 border-b-2 border-ink bg-sunken px-4 py-2 font-ui text-xs font-semibold uppercase">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-ink bg-brand" />
              {t('scene')}
            </h2>
            <div className="hs-dots flex flex-col gap-5 p-4 sm:p-5">{scene}</div>
          </section>
        </main>
      </div>
    </MotionConfig>
  );
}

interface SceneProps {
  story: Story;
  state: StoryState;
  dispatch: (action: StoryAction) => void;
  t: StoryT;
}

/** The old way: a folder that fills up with copies nobody can tell apart. */
function CopiesScene({ story, state, dispatch, t }: SceneProps) {
  const can = canDo(story, state);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-mono text-sm font-semibold">
          <FolderIcon className="h-5 w-5" />
          {t('folder')}
        </p>
        <button
          type="button"
          disabled={!can.saveCopy}
          onClick={() => dispatch({ type: 'save-copy' })}
          className={`hs-btn px-4 py-2 text-xs ${can.saveCopy ? 'hs-btn-primary' : ''}`}
        >
          {t('saveCopy')}
        </button>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <AnimatePresence initial={false}>
          {story.labels.slice(0, state.copies).map((name, i) => (
            <motion.li
              key={name}
              layout
              initial={{ opacity: 0, scale: 0.6, y: -24, rotate: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotate: i % 2 === 0 ? -1 : 1.2 }}
              transition={SPRING}
            >
              <FileCard name={name} text={story.versions[i] ?? ''} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </>
  );
}

/** The Git way: one file, and a row of snapshots with messages. */
function SnapshotsScene({ story, state, dispatch, t }: SceneProps) {
  const can = canDo(story, state);
  const changed = hasChanges(state);
  const badge = changed
    ? {
        text: state.snapshots === 0 ? t('notSaved') : t('changed'),
        className: 'bg-orange-soft text-orange',
      }
    : { text: t('saved'), className: 'bg-green-soft text-green' };
  return (
    <>
      <div className="relative">
        <FileCard name={story.file} text={story.versions[state.version] ?? ''} badge={badge} />
        {/* A camera flash over the file when a snapshot is taken. */}
        <AnimatePresence>
          {state.snapshots > 0 && (
            <motion.span
              key={state.snapshots}
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-md bg-white"
              initial={{ opacity: 0.95 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
            />
          )}
        </AnimatePresence>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!can.edit}
          onClick={() => dispatch({ type: 'edit' })}
          className={`hs-btn px-4 py-2 text-xs ${can.edit ? 'hs-btn-primary' : ''}`}
        >
          {t('editFile')}
        </button>
        <button
          type="button"
          disabled={!can.snapshot}
          onClick={() => dispatch({ type: 'snapshot' })}
          className={`hs-btn px-4 py-2 text-xs ${can.snapshot ? 'hs-btn-primary' : ''}`}
        >
          {t('takeSnapshot')}
        </button>
      </div>
      <Timeline story={story} state={state} t={t} />
    </>
  );
}

/** Hedi stands on a snapshot; tapping another moves Hedi there and the file follows. */
function TravelScene({ story, state, dispatch, t }: SceneProps) {
  const can = canDo(story, state);
  return (
    <>
      <Timeline
        story={story}
        state={state}
        t={t}
        onPick={can.travel ? (to) => dispatch({ type: 'travel', to }) : undefined}
      />
      <FileCard
        name={story.file}
        text={story.versions[state.head] ?? ''}
        badge={{
          text: t('snapshotLabel', {
            n: state.head + 1,
            label: story.labels[state.head] ?? '',
          }),
          className: 'bg-sky-soft text-sky',
        }}
      />
    </>
  );
}

function Timeline({
  story,
  state,
  t,
  onPick,
}: {
  story: Story;
  state: StoryState;
  t: StoryT;
  onPick?: (index: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="font-ui text-xs font-semibold text-muted uppercase">{t('history')}</p>
      {state.snapshots === 0 ? (
        <p className="rounded-md border-2 border-dashed border-ink/30 px-3 py-6 text-center text-sm text-muted">
          {t('noSnapshots')}
        </p>
      ) : (
        <ol className="flex items-start pt-16">
          <AnimatePresence initial={false}>
            {story.labels.slice(0, state.snapshots).map((label, i) => {
              const isHead = i === state.head;
              const name = t('snapshotLabel', { n: i + 1, label });
              const circle = `relative z-10 flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-ink font-mono text-sm font-semibold shadow-pop-sm transition-colors ${isHead ? 'bg-brand text-white' : 'bg-sky text-white'}`;
              return (
                <motion.li
                  key={label}
                  initial={{ opacity: 0, scale: 0.3, y: -30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={SPRING}
                  className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5 px-1 text-center"
                >
                  {i > 0 && (
                    <span
                      aria-hidden
                      className="absolute top-[19px] right-1/2 h-[5px] w-full border-y-2 border-ink bg-sky"
                    />
                  )}
                  {isHead && (
                    <motion.span
                      layoutId="story-hedi"
                      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                      className="absolute -top-16 z-20"
                    >
                      <Hedi className="h-14 w-12" />
                      <span className="sr-only">{t('hediHere')}</span>
                    </motion.span>
                  )}
                  {onPick ? (
                    <motion.button
                      type="button"
                      onClick={() => onPick(i)}
                      aria-label={name}
                      aria-current={isHead ? 'true' : undefined}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.92 }}
                      className={`${circle} cursor-pointer ring-4 ring-yellow/70`}
                    >
                      {i + 1}
                    </motion.button>
                  ) : (
                    <span className={circle}>{i + 1}</span>
                  )}
                  <span className="text-xs leading-tight font-semibold break-words">{label}</span>
                  <span className="font-mono text-[10px] leading-tight text-muted">
                    {HASHES[i]}
                    <br />
                    {t('author')} · {TIMES[i]}
                  </span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      )}
    </div>
  );
}

/** A file with its text; changed lines glow for a moment. */
function FileCard({
  name,
  text,
  badge,
}: {
  name: string;
  text: string;
  badge?: { text: string; className: string };
}) {
  const lines = text.replace(/\n$/, '').split('\n');
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-md border-2 border-ink bg-card shadow-pop-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-sunken px-3 py-1.5">
        <span className="flex min-w-0 items-center gap-1.5 font-mono text-xs font-semibold">
          <FileIcon className="h-4 w-4 shrink-0" />
          <span className="truncate">{name}</span>
        </span>
        {badge && (
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={badge.text}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className={`rounded-sm border-2 border-ink px-1.5 font-ui text-[10px] font-semibold uppercase ${badge.className}`}
            >
              {badge.text}
            </motion.span>
          </AnimatePresence>
        )}
      </div>
      <div className="flex flex-col px-3 py-2 font-mono text-sm leading-relaxed">
        <AnimatePresence initial={false} mode="popLayout">
          {lines.map((line, i) => (
            <motion.p
              // biome-ignore lint/suspicious/noArrayIndexKey: a line is its position and its text
              key={`${i}:${line}`}
              layout
              initial={{ opacity: 0, x: -10, backgroundColor: 'rgba(252, 212, 81, 0.6)' }}
              animate={{ opacity: 1, x: 0, backgroundColor: 'rgba(252, 212, 81, 0)' }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.45 }}
              className={`rounded-sm px-1 ${i === 0 ? 'font-semibold' : ''}`}
            >
              {line}
            </motion.p>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** A quiz question with lettered options; shared with the lessons. */
export function Question({
  question,
  picked,
  onPick,
  title,
}: {
  question: NonNullable<Story['steps'][number]['question']>;
  picked: number | null;
  onPick: (option: number) => void;
  title: string;
}) {
  const solved = picked === question.answer;
  return (
    <fieldset className="flex flex-col gap-2 rounded-md border-2 border-ink bg-sky-soft p-3">
      <legend className="sr-only">{title}</legend>
      <p className="font-ui text-xs font-semibold text-sky uppercase" aria-hidden>
        {title}
      </p>
      <p className="text-sm font-medium">{question.prompt}</p>
      <ul className="flex flex-col gap-2">
        {question.options.map((option, i) => {
          const isPicked = picked === i;
          const right = isPicked && i === question.answer;
          const wrong = isPicked && i !== question.answer;
          return (
            <li key={option}>
              <motion.button
                type="button"
                disabled={solved}
                aria-pressed={isPicked}
                onClick={() => onPick(i)}
                animate={wrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                transition={{ duration: 0.4 }}
                className={`flex w-full items-center gap-2 rounded-md border-2 border-ink px-3 py-2 text-left text-sm shadow-pop-sm transition-colors disabled:cursor-default ${right ? 'bg-green text-white' : wrong ? 'bg-brand-soft' : 'bg-card hover:bg-yellow-soft'}`}
              >
                <span
                  aria-hidden
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-current font-mono text-[10px]"
                >
                  {right ? '✓' : String.fromCharCode(65 + i)}
                </span>
                {option}
              </motion.button>
            </li>
          );
        })}
      </ul>
      <AnimatePresence mode="wait" initial={false}>
        {picked !== null && (
          <motion.p
            key={solved ? 'right' : `wrong-${picked}`}
            role="status"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`overflow-hidden text-sm ${solved ? 'font-medium text-green' : 'text-brand'}`}
          >
            {solved ? question.right : question.wrong}
          </motion.p>
        )}
      </AnimatePresence>
    </fieldset>
  );
}

export function StopLink({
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

/** The end of a stop: three stars, Hedi's last line, and the road on. */
export function StoryDone({
  outro,
  next,
  mapHref,
  onClose,
  text,
}: {
  outro: string;
  /** The small line under the stars; the story text by default. */
  text?: string;
  next?: { href: string; label: string };
  mapHref: string;
  onClose: () => void;
}) {
  const tr = useTranslations();
  const t = useTranslations('story');
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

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
        aria-labelledby="story-done-title"
        initial={{ scale: 0.8, y: 30, rotate: -2 }}
        animate={{ scale: 1, y: 0, rotate: 0 }}
        exit={{ scale: 0.9, y: 20, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        onClick={(event) => event.stopPropagation()}
        className="hs-card flex w-full max-w-sm flex-col items-center gap-4 p-6 text-center"
      >
        <h2 id="story-done-title" className="font-ui text-2xl font-semibold uppercase">
          {t('doneTitle')}
        </h2>
        <div
          className="flex items-end gap-2"
          role="img"
          aria-label={tr('game.starsEarned', { n: 3 })}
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
                fill="var(--color-yellow)"
                stroke="var(--color-ink)"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </motion.svg>
          ))}
        </div>
        <p className="text-xs text-muted">{text ?? t('doneText')}</p>
        <div className="flex items-start gap-3 rounded-md border-2 border-ink bg-yellow-soft p-3 text-left text-sm text-ink-soft">
          <Hedi className="h-12 w-10 shrink-0" />
          <p>
            <span className="block font-ui text-xs font-semibold text-brand uppercase">
              {tr('game.hediSays')}
            </span>
            {outro}
          </p>
        </div>
        {next && (
          <Link
            href={next.href}
            autoFocus
            className="hs-btn hs-btn-primary w-full px-6 py-3 text-sm"
          >
            {next.label}
            <ArrowIcon dir="right" className="h-4 w-4" />
          </Link>
        )}
        <div className="flex w-full gap-2">
          <Link href={mapHref} className="hs-btn flex-1 px-3 py-2 text-xs">
            {tr('game.backToMap')}
          </Link>
          <button type="button" onClick={onClose} className="hs-btn flex-1 px-3 py-2 text-xs">
            {tr('game.stay')}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function FolderIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M3 6.5A1.5 1.5 0 014.5 5H9l2 2.5h8.5A1.5 1.5 0 0121 9v9.5a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 18.5z"
        fill="var(--color-yellow)"
        stroke="var(--color-ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FileIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M6 3h8l4 4v14H6z M14 3v4h4"
        fill="var(--color-card)"
        stroke="var(--color-ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
