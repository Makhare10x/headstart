'use client';

import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { BookIcon, LockIcon, ResetIcon, StarIcon, StarRow } from '@/components/ui/Icons';
import {
  clearProgress,
  currentLevel,
  hasSavedWork,
  isDone,
  isUnlocked,
  totalStars,
} from '@/lib/progress';
import { useProgress } from '@/lib/use-progress';

export interface MapLevel {
  id: string;
  title: string;
  goal: string;
  /** A watch-and-tap lesson rather than a level: drawn with a book instead of a number. */
  lesson?: boolean;
}

export interface MapWorld {
  n: number;
  title: string;
  text: string;
  levels: MapLevel[];
}

/** Each world has its own colour on the map; done levels and their road take it. */
const WORLD_COLORS: Record<number, { solid: string; soft: string }> = {
  0: { solid: 'var(--color-yellow)', soft: 'var(--color-yellow-soft)' },
  1: { solid: 'var(--color-sky)', soft: 'var(--color-sky-soft)' },
  2: { solid: 'var(--color-teal)', soft: 'var(--color-teal-soft)' },
  3: { solid: 'var(--color-orange)', soft: 'var(--color-orange-soft)' },
  4: { solid: 'var(--color-violet)', soft: 'var(--color-violet-soft)' },
  5: { solid: 'var(--color-pink)', soft: 'var(--color-brand-soft)' },
  6: { solid: 'var(--color-green)', soft: 'var(--color-green-soft)' },
};

/** Height of one stop on the road, in pixels. */
const ROW = 116;
/** Node centres zigzag around the middle; labels sit on the outer side. */
const xOf = (i: number) => (i % 2 === 0 ? 38 : 62);
const yOf = (i: number) => i * ROW + ROW / 2;

/** The road through one world: in from the top, through every stop, then on to the next world. */
function roadSegments(count: number, exit: boolean): string[] {
  const points = [
    { x: 50, y: 0 },
    ...Array.from({ length: count }, (_, i) => ({ x: xOf(i), y: yOf(i) })),
    ...(exit ? [{ x: 50, y: count * ROW }] : []),
  ];
  return points.slice(1).map((p, i) => {
    const a = points[i] as { x: number; y: number };
    const midY = (a.y + p.y) / 2;
    return `M${a.x} ${a.y} C${a.x} ${midY} ${p.x} ${midY} ${p.x} ${p.y}`;
  });
}

export function LevelMap({ worlds }: { worlds: MapWorld[] }) {
  const locale = useLocale();
  const t = useTranslations('levels');
  const progress = useProgress();
  const ids = worlds.flatMap((w) => w.levels.map((l) => l.id));
  const current = currentLevel(progress, ids);
  const doneCount = ids.filter((id) => isDone(progress, id)).length;
  const allDone = doneCount === ids.length;
  const currentLevelData = worlds.flatMap((w) => w.levels).find((l) => l.id === current);
  const [confirmReset, setConfirmReset] = useState(false);
  // Work in progress lives only in this browser, so it is read after the page loads.
  const [savedWork, setSavedWork] = useState(false);
  const idsKey = ids.join(' ');
  useEffect(() => {
    setSavedWork(hasSavedWork(idsKey.split(' ')));
  }, [idsKey]);

  // Bring the level to play next into view when coming back to the map.
  const currentRef = useRef<HTMLAnchorElement>(null);
  const scrolled = useRef(false);
  useEffect(() => {
    if (scrolled.current || doneCount === 0) return;
    scrolled.current = true;
    currentRef.current?.scrollIntoView({ block: 'center' });
  }, [doneCount]);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {confirmReset && (
          <ResetDialog
            stars={totalStars(progress, ids)}
            done={doneCount}
            onConfirm={() => {
              clearProgress(ids);
              setSavedWork(false);
              setConfirmReset(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onCancel={() => setConfirmReset(false)}
          />
        )}
      </AnimatePresence>
      <div className="flex flex-col gap-8">
        <div className="hs-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <p className="font-mono text-xs text-muted">
              {t('levelsDone', { done: doneCount, total: ids.length })}
            </p>
            <p className="flex items-center gap-2 font-ui text-2xl font-semibold">
              <StarIcon filled className="h-7 w-7" />
              {totalStars(progress, ids)}
              <span className="text-base text-muted">/ {ids.length * 3}</span>
              <span className="sr-only">{t('stars')}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {currentLevelData && (
              <Link
                href={`/${locale}/level/${currentLevelData.id}`}
                className="hs-btn hs-btn-primary px-6 py-3 text-sm"
              >
                {allDone
                  ? t('playAgain')
                  : t(doneCount === 0 ? 'start' : 'continue', { id: currentLevelData.id })}
              </Link>
            )}
            <button
              type="button"
              disabled={doneCount === 0 && !savedWork}
              onClick={() => setConfirmReset(true)}
              className="hs-btn px-4 py-3 text-sm"
            >
              <ResetIcon className="h-4 w-4" />
              {t('reset')}
            </button>
          </div>
        </div>

        <ol className="flex flex-col">
          {worlds.map((world, wi) => {
            const color =
              WORLD_COLORS[world.n] ?? (WORLD_COLORS[1] as { solid: string; soft: string });
            const worldIds = world.levels.map((l) => l.id);
            const firstOpen = isUnlocked(progress, ids, worldIds[0] ?? '');
            const segments = roadSegments(world.levels.length, wi < worlds.length - 1);
            const height = world.levels.length * ROW;
            return (
              <li key={world.n} aria-labelledby={`world-${world.n}`}>
                {/* The banner sits on the road between worlds. */}
                <div className="relative flex justify-center">
                  {wi > 0 && (
                    <span
                      aria-hidden
                      className="absolute top-0 h-1/2 w-1.5 border-x-2 border-ink"
                      style={{ background: firstOpen ? color.solid : 'var(--color-line-soft)' }}
                    />
                  )}
                  <div
                    className={`relative z-10 flex w-full max-w-[520px] flex-col gap-1 rounded-lg border-2 border-ink p-4 text-center shadow-pop ${firstOpen ? 'text-ink' : 'text-muted'}`}
                    // Always an opaque fill: the road runs behind the banner.
                    style={{ background: firstOpen ? color.soft : 'var(--color-sunken)' }}
                  >
                    <p
                      className={`flex items-center justify-center gap-1.5 font-mono text-xs ${firstOpen ? 'text-ink-soft' : 'text-muted'}`}
                    >
                      {!firstOpen && <LockIcon className="h-4 w-4 text-line-soft" />}
                      {t('world', { n: world.n })}
                      {' · '}
                      {t('worldStars', {
                        n: totalStars(progress, worldIds),
                        total: worldIds.length * 3,
                      })}
                    </p>
                    <h2
                      id={`world-${world.n}`}
                      className="font-ui text-2xl font-semibold uppercase sm:text-3xl"
                    >
                      {world.title}
                    </h2>
                    <p className={`text-sm ${firstOpen ? 'text-ink-soft' : 'text-muted'}`}>
                      {world.text}
                    </p>
                  </div>
                </div>

                <div className="relative mx-auto w-full max-w-[560px]" style={{ height }}>
                  <svg
                    aria-hidden
                    className="absolute inset-0 h-full w-full overflow-visible"
                    viewBox={`0 0 100 ${height}`}
                    preserveAspectRatio="none"
                  >
                    {segments.map((d, i) => {
                      // Segment i leads into stop i (or out of the world when i is the last).
                      const target = world.levels[i]?.id;
                      const open = target
                        ? isUnlocked(progress, ids, target)
                        : isDone(progress, worldIds[worldIds.length - 1] ?? '');
                      return (
                        <g key={d}>
                          <path
                            d={d}
                            fill="none"
                            stroke="var(--color-ink)"
                            strokeWidth={open ? 12 : 10}
                            strokeLinecap="round"
                            vectorEffect="non-scaling-stroke"
                          />
                          <path
                            d={d}
                            fill="none"
                            stroke={open ? color.solid : 'var(--color-line-soft)'}
                            strokeWidth={open ? 7 : 5}
                            strokeLinecap="round"
                            strokeDasharray={open ? undefined : '2 10'}
                            vectorEffect="non-scaling-stroke"
                          />
                        </g>
                      );
                    })}
                  </svg>

                  <ol>
                    {world.levels.map((level, i) => {
                      const result = progress.levels[level.id];
                      const unlocked = isUnlocked(progress, ids, level.id);
                      const isCurrent = level.id === current && !result;
                      const left = i % 2 === 0;
                      const number = level.id.split('.')[1];
                      const label = t(level.lesson ? 'lessonLabel' : 'levelLabel', {
                        id: level.id,
                        title: level.title,
                      });
                      const status = result
                        ? t('starsOf', { n: result.stars })
                        : unlocked
                          ? t('open')
                          : t('locked', { id: ids[ids.indexOf(level.id) - 1] ?? '' });
                      return (
                        <li
                          key={level.id}
                          className="absolute flex w-full items-center"
                          style={{ top: yOf(i), transform: 'translateY(-50%)' }}
                        >
                          <span
                            className={`absolute flex flex-col gap-0.5 ${left ? 'right-[calc(62%+40px)] items-end text-right' : 'left-[calc(62%+40px)] items-start text-left'}`}
                            style={{ maxWidth: 'calc(38% - 44px)' }}
                            aria-hidden
                          >
                            <span className="font-mono text-[11px] text-muted">
                              {level.lesson ? `${t('lesson')} · ${level.id}` : level.id}
                            </span>
                            <span
                              className={`font-ui text-sm leading-tight font-semibold uppercase sm:text-base ${unlocked ? 'text-ink' : 'text-muted'}`}
                            >
                              {level.title}
                            </span>
                            {isCurrent && (
                              <span className="hidden text-xs text-ink-soft sm:block">
                                {level.goal}
                              </span>
                            )}
                          </span>

                          <div
                            className="absolute flex -translate-x-1/2 flex-col items-center"
                            style={{ left: `${xOf(i)}%` }}
                          >
                            {unlocked ? (
                              <Link
                                ref={isCurrent ? currentRef : undefined}
                                href={`/${locale}/level/${level.id}`}
                                aria-label={`${label}. ${status}`}
                                aria-current={isCurrent ? 'step' : undefined}
                                className="group relative block"
                              >
                                {isCurrent && (
                                  <motion.span
                                    aria-hidden
                                    className="absolute -inset-2 rounded-full border-4 border-brand"
                                    animate={{ scale: [1, 1.18, 1], opacity: [0.9, 0.2, 0.9] }}
                                    transition={{
                                      duration: 1.8,
                                      repeat: Infinity,
                                      ease: 'easeInOut',
                                    }}
                                  />
                                )}
                                <motion.span
                                  whileHover={{ scale: 1.08, rotate: -3 }}
                                  whileTap={{ scale: 0.94 }}
                                  transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                                  className={`flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-ink font-ui text-2xl font-semibold shadow-pop ${isCurrent ? 'bg-brand text-white' : result ? 'text-white' : 'bg-card text-ink'}`}
                                  style={result ? { background: color.solid } : undefined}
                                >
                                  {level.lesson ? <BookIcon className="h-8 w-8" /> : number}
                                </motion.span>
                              </Link>
                            ) : (
                              <span
                                role="img"
                                aria-label={`${label}. ${status}`}
                                className="flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-ink bg-sunken text-line-soft"
                              >
                                <LockIcon className="h-6 w-6" />
                              </span>
                            )}
                            <span className="absolute top-full mt-1.5">
                              {result ? (
                                <StarRow count={result.stars} className="h-4 w-4" />
                              ) : isCurrent ? (
                                <span className="rounded-sm border-2 border-ink bg-yellow px-1.5 font-ui text-[10px] font-semibold whitespace-nowrap uppercase">
                                  {t('here')}
                                </span>
                              ) : null}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </li>
            );
          })}
        </ol>
        {allDone && (
          <p className="hs-card mx-auto max-w-[520px] bg-yellow-soft p-4 text-center font-ui text-sm uppercase">
            {t('allDone')}
          </p>
        )}
      </div>
    </MotionConfig>
  );
}

/** Asks before wiping progress, and says exactly what will go. */
function ResetDialog({
  stars,
  done,
  onConfirm,
  onCancel,
}: {
  stars: number;
  done: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations('levels');
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onCancel}
    >
      <motion.div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reset-title"
        aria-describedby="reset-text"
        initial={{ scale: 0.85, y: 24, rotate: 2 }}
        animate={{ scale: 1, y: 0, rotate: 0 }}
        exit={{ scale: 0.9, y: 16, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 22 }}
        onClick={(event) => event.stopPropagation()}
        className="hs-card flex w-full max-w-sm flex-col gap-4 p-6"
      >
        <h2 id="reset-title" className="font-ui text-xl font-semibold uppercase">
          {t('resetTitle')}
        </h2>
        <div className="flex gap-3">
          <p className="flex flex-1 flex-col items-center gap-1 rounded-md border-2 border-ink bg-yellow-soft p-3">
            <span className="flex items-center gap-1.5 font-ui text-2xl font-semibold">
              <StarIcon filled className="h-6 w-6" />
              {stars}
            </span>
            <span className="text-xs text-ink-soft">{t('stars')}</span>
          </p>
          <p className="flex flex-1 flex-col items-center gap-1 rounded-md border-2 border-ink bg-sky-soft p-3">
            <span className="font-ui text-2xl font-semibold">{done}</span>
            <span className="text-xs text-ink-soft">{t('finished')}</span>
          </p>
        </div>
        <p id="reset-text" className="text-sm text-ink-soft">
          {t('resetText')}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            // biome-ignore lint/a11y/noAutofocus: a modal must take focus; the safe choice gets it
            autoFocus
            onClick={onCancel}
            className="hs-btn flex-1 px-3 py-2.5 text-xs"
          >
            {t('resetNo')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="hs-btn hs-btn-primary flex-1 px-3 py-2.5 text-xs"
          >
            {t('resetYes')}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
