'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import type { SceneBranch, SceneCommit, SceneModel } from '@/lib/scene';
import { BRAND, branchColor, branchSoft, INK } from './palette';

const STEP = 104;
const LANE = 112;
const R = 15;
const PILL_H = 24;
const PILL_GAP = 6;
const CHAR_W = 7.3;
const HEAD_W = 58;
/** Distance from a commit up to the centre of its first label. */
const LABEL_OFFSET = R + 22;

const spring = { type: 'spring', stiffness: 260, damping: 24 } as const;
const bouncy = { type: 'spring', stiffness: 420, damping: 16 } as const;

const pillWidth = (text: string) => Math.round(20 + text.length * CHAR_W);
const laneTagWidth = (text: string) => Math.round(18 + text.length * 7.6);

interface Point {
  x: number;
  y: number;
}

/** A cubic curve, also for straight edges, so a moving edge can morph smoothly. */
function edgePath(a: Point, b: Point): string {
  const bend = Math.min(STEP * 0.6, Math.abs(b.x - a.x) / 2);
  return `M ${a.x} ${a.y} C ${a.x + bend} ${a.y}, ${b.x - bend} ${b.y}, ${b.x} ${b.y}`;
}

function Pill({
  text,
  fill,
  color,
  stroke,
  width,
  dashed,
}: {
  text: string;
  fill: string;
  color: string;
  stroke: string;
  width: number;
  dashed?: boolean;
}) {
  return (
    <>
      <rect
        x={-width / 2 + 2}
        y={-PILL_H / 2 + 2}
        width={width}
        height={PILL_H}
        rx={7}
        fill={INK}
      />
      <rect
        x={-width / 2}
        y={-PILL_H / 2}
        width={width}
        height={PILL_H}
        rx={7}
        fill={fill}
        stroke={stroke}
        strokeWidth={2}
        strokeDasharray={dashed ? '4 3' : undefined}
      />
      <text
        y={4.5}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize={12}
        fontWeight={600}
        fill={color}
      >
        {text}
      </text>
    </>
  );
}

function CommitNode({
  commit,
  at,
  from,
  isHead,
  pending = false,
  pendingLabel = '',
  bare = false,
}: {
  commit: SceneCommit;
  at: Point;
  /** Where a copied commit (cherry-pick, rebase) flies in from: the commit it copies. */
  from?: Point;
  isHead: boolean;
  /** A commit the learner has yet to make, in the goal preview: dashed, with no hash. */
  pending?: boolean;
  pendingLabel?: string;
  /** No hash or subject under the commit, for a small preview. */
  bare?: boolean;
}) {
  const color = branchColor(commit.color);
  const subject = commit.subject.length > 14 ? `${commit.subject.slice(0, 13)}…` : commit.subject;
  return (
    <motion.g
      initial={
        from ? { x: from.x, y: from.y - 36, opacity: 0.5 } : { x: at.x, y: at.y, opacity: 0 }
      }
      animate={{ x: at.x, y: at.y, opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
      transition={from ? { ...spring, stiffness: 140, damping: 20 } : spring}
    >
      <title>{pending ? pendingLabel : `${commit.short} ${commit.subject}`}</title>
      <motion.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={bouncy}>
        {/* A ring that bursts out once when the commit is made. */}
        <motion.circle
          r={R}
          fill="none"
          stroke={color}
          strokeWidth={3}
          initial={{ scale: 1, opacity: 0.8 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
        {pending ? (
          <circle r={R} fill="#fff" stroke={color} strokeWidth={3} strokeDasharray="5 4" />
        ) : (
          <>
            <circle r={R} cx={2} cy={2} fill={INK} />
            <circle r={R} fill={color} stroke={INK} strokeWidth={3} />
          </>
        )}
        {isHead && <circle r={5} fill="#fff" stroke={INK} strokeWidth={2} />}
      </motion.g>
      {pending ? (
        <text
          y={R + 18}
          textAnchor="middle"
          fontFamily="var(--font-body)"
          fontSize={11}
          fill="#8a837a"
        >
          {pendingLabel}
        </text>
      ) : bare ? null : (
        <>
          <text
            y={R + 18}
            textAnchor="middle"
            fontFamily="var(--font-mono)"
            fontSize={11}
            fill={INK}
            fontWeight={600}
          >
            {commit.short}
          </text>
          <text
            y={R + 32}
            textAnchor="middle"
            fontFamily="var(--font-body)"
            fontSize={11}
            fill="#4b4744"
          >
            {subject}
          </text>
        </>
      )}
    </motion.g>
  );
}

function BranchLabel({
  branch,
  at,
  current,
  drop,
}: {
  branch: SceneBranch | { name: string; color: number };
  at: Point;
  current: boolean;
  /** Distance from the label down to its commit, for the "new branch" sparkle. */
  drop: number;
}) {
  const width = pillWidth(branch.name);
  const color = branchColor(branch.color);
  return (
    <motion.g
      initial={{ x: at.x, y: at.y - 40, opacity: 0 }}
      animate={{ x: at.x, y: at.y, opacity: 1 }}
      exit={{ opacity: 0, y: at.y - 28, transition: { duration: 0.25 } }}
      transition={{ ...spring, y: bouncy }}
    >
      {/* New branch: a burst of colour around its commit. */}
      <motion.circle
        cy={drop}
        r={R}
        fill={color}
        initial={{ scale: 1, opacity: 0.55 }}
        animate={{ scale: 3.2, opacity: 0 }}
        transition={{ duration: 0.9, ease: 'easeOut', delay: 0.15 }}
      />
      <motion.g initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={bouncy}>
        <Pill
          text={branch.name}
          width={width}
          fill={branchSoft(branch.color)}
          color={INK}
          stroke={INK}
        />
      </motion.g>
      {current && (
        <motion.rect
          x={-width / 2 - 4}
          y={-PILL_H / 2 - 4}
          width={width + 8}
          height={PILL_H + 8}
          rx={10}
          fill="none"
          stroke={BRAND}
          strokeWidth={2}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        />
      )}
    </motion.g>
  );
}

function HeadMarker({ at, detached }: { at: Point; detached: boolean }) {
  return (
    <motion.g
      initial={{ x: at.x, y: at.y - 30, opacity: 0 }}
      animate={{ x: at.x, y: at.y, opacity: 1 }}
      transition={spring}
      aria-hidden
    >
      {/* Detached, HEAD floats loose with a small worried wobble. MotionConfig's
          reducedMotion="user" turns this transform animation off for those who ask. */}
      <motion.g
        key={detached ? 'loose' : 'attached'}
        animate={detached ? { y: [0, -4, 0], rotate: [-4, 4, -4] } : { y: 0, rotate: 0 }}
        transition={
          detached ? { duration: 2.4, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' } : spring
        }
      >
        <Pill text="HEAD" width={HEAD_W} fill={BRAND} color="#fff" stroke={INK} />
        {/* Arrow towards the branch (or down to the commit when detached). */}
        {detached ? (
          <path
            d={`M -6 ${PILL_H / 2 + 2} L 6 ${PILL_H / 2 + 2} L 0 ${PILL_H / 2 + 10} Z`}
            fill={BRAND}
            stroke={INK}
            strokeWidth={1.5}
          />
        ) : (
          <path
            d={`M ${HEAD_W / 2 + 2} -6 L ${HEAD_W / 2 + 10} 0 L ${HEAD_W / 2 + 2} 6 Z`}
            fill={BRAND}
            stroke={INK}
            strokeWidth={1.5}
          />
        )}
      </motion.g>
    </motion.g>
  );
}

/** The animated commit graph: commits, branches and HEAD, drawn in SVG. */
export function CommitGraph({
  scene,
  pending,
  fit = false,
  origins,
}: {
  scene: SceneModel;
  /** Goal preview: commits still to be made, drawn dashed. */
  pending?: ReadonlySet<string>;
  /** Shrink the whole graph into its box instead of scrolling, for a small preview. */
  fit?: boolean;
  /** New commit to the commit it copies, so copies fly in from their original. */
  origins?: ReadonlyMap<string, string>;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  // Positions from the previous render: a rebased commit's original may be gone by now.
  const lastPos = useRef(new Map<string, Point>());
  const g = useTranslations('graph');

  // Labels stacked above each commit, in a stable order (default branch first).
  const labelsAt = new Map<string, SceneBranch[]>();
  for (const b of scene.branches) labelsAt.set(b.hash, [...(labelsAt.get(b.hash) ?? []), b]);
  const unborn = scene.commits.length === 0 && scene.head.branch !== null;
  const tallest = Math.max(
    1,
    ...[...labelsAt.values()].map((l) => l.length + (scene.head.detached ? 1 : 0)),
  );
  const top = 40 + tallest * (PILL_H + PILL_GAP);

  // Room on the left for HEAD next to the longest branch name.
  const names = [...scene.branches.map((b) => b.name), scene.head.branch ?? ''];
  const LEFT = Math.max(
    112,
    ...names.map((n) => pillWidth(n) / 2 + 14 + HEAD_W + 20),
    ...scene.lanes.map((l) => 14 + laneTagWidth(l.name) + 40),
  );
  const lanes = Math.max(1, scene.lanes.length);
  const pos = new Map<string, Point>(
    scene.commits.map((c) => [c.hash, { x: LEFT + c.x * STEP, y: top + c.lane * LANE }]),
  );
  const headCommit = scene.commits.find((c) => c.hash === scene.head.hash);
  const headAt = scene.head.hash ? pos.get(scene.head.hash) : undefined;

  useEffect(() => {
    lastPos.current = pos;
  });

  // The commit that `git commit` would make next, while something is staged or a merge waits.
  // A waiting merge draws its second parent; a cherry-pick, revert or rebase step draws a
  // dashed link from the commit it copies or undoes.
  const waiting = scene.merge && scene.merge.kind !== 'stash' ? scene.merge : null;
  const mergeAt = waiting ? pos.get(waiting.hash) : undefined;
  const ghost: Point | null = unborn
    ? { x: LEFT, y: top }
    : (scene.stagedCount > 0 || scene.merge) && headAt && headCommit
      ? { x: LEFT + scene.commits.length * STEP, y: headAt.y }
      : null;

  const columns = scene.commits.length + (ghost && !unborn ? 1 : 0);
  const width = LEFT + Math.max(1, columns) * STEP + 40;
  const height = top + (lanes - 1) * LANE + (fit ? 48 : 96);
  const axisY = height - 18;

  const labelPoint = (hash: string, index: number): Point => {
    const p = pos.get(hash)!;
    return { x: p.x, y: p.y - LABEL_OFFSET - index * (PILL_H + PILL_GAP) };
  };

  let headPoint: Point | null = null;
  if (scene.head.detached && headAt) {
    const n = labelsAt.get(scene.head.hash!)?.length ?? 0;
    headPoint = labelPoint(scene.head.hash!, n);
  } else if (scene.head.branch) {
    const branch = scene.branches.find((b) => b.name === scene.head.branch);
    if (branch) {
      const index = labelsAt.get(branch.hash)!.indexOf(branch);
      const p = labelPoint(branch.hash, index);
      headPoint = { x: p.x - pillWidth(branch.name) / 2 - 14 - HEAD_W / 2, y: p.y };
    } else if (ghost) {
      const p = { x: ghost.x, y: ghost.y - LABEL_OFFSET };
      headPoint = { x: p.x - pillWidth(scene.head.branch) / 2 - 14 - HEAD_W / 2, y: p.y };
    }
  }

  // Keep the newest commit in view.
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll whenever the graph grows
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
  }, [columns]);

  if (!scene.initialized) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-xs rounded-lg border-2 border-dashed border-muted bg-card/80 p-5 text-center"
        >
          <p className="font-ui text-sm font-semibold uppercase">{g('noRepo')}</p>
          <p className="mt-1 text-sm text-ink-soft">
            {g.rich('noRepoText', {
              cmd: () => <code className="rounded bg-sunken px-1 font-mono">git init</code>,
            })}
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div ref={scroller} className={`h-full w-full ${fit ? 'overflow-hidden' : 'overflow-auto'}`}>
      <svg
        width={fit ? '100%' : width}
        height={fit ? '100%' : height}
        viewBox={fit ? `0 0 ${width} ${height}` : undefined}
        role="img"
        aria-label={g('label')}
        className={`block overflow-visible ${fit ? '' : 'min-h-full'}`}
      >
        {/* Lanes: one coloured track per branch line, named on the left. */}
        <AnimatePresence initial={false}>
          {scene.lanes.map((lane, i) => {
            const y = top + i * LANE;
            return (
              <motion.g
                key={lane.name}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.line
                  x1={16}
                  y1={y}
                  y2={y}
                  stroke={branchSoft(lane.color)}
                  strokeWidth={12}
                  strokeLinecap="round"
                  initial={{ x2: 16 }}
                  animate={{ x2: width - 24 }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
                {/* The lane's name sits on its track, in the left gutter. */}
                <rect
                  x={14}
                  y={y - 11}
                  width={laneTagWidth(lane.name)}
                  height={22}
                  rx={11}
                  fill={branchColor(lane.color)}
                  stroke={INK}
                  strokeWidth={2}
                />
                <text
                  x={14 + laneTagWidth(lane.name) / 2}
                  y={y + 4}
                  textAnchor="middle"
                  fontFamily="var(--font-ui)"
                  fontSize={11}
                  fontWeight={600}
                  fill="#fff"
                  style={{ textTransform: 'uppercase' }}
                >
                  {lane.name}
                </text>
              </motion.g>
            );
          })}
        </AnimatePresence>

        {/* Time runs left to right. */}
        <g aria-hidden display={fit ? 'none' : undefined}>
          <line x1={18} x2={width - 34} y1={axisY} y2={axisY} stroke="#cfc4b4" strokeWidth={1.5} />
          <path
            d={`M ${width - 34} ${axisY - 4} L ${width - 26} ${axisY} L ${width - 34} ${axisY + 4} Z`}
            fill="#cfc4b4"
          />
          <text x={18} y={axisY - 6} fontSize={10} fill="#8a837a" fontFamily="var(--font-body)">
            {g('older')}
          </text>
          <text
            x={width - 34}
            y={axisY - 6}
            textAnchor="end"
            fontSize={10}
            fill="#8a837a"
            fontFamily="var(--font-body)"
          >
            {g('newer')}
          </text>
        </g>

        <AnimatePresence initial={false}>
          {scene.commits.flatMap((c) =>
            c.parents.map((p) => {
              const a = pos.get(p);
              const b = pos.get(c.hash);
              if (!a || !b) return null;
              const d = edgePath({ x: a.x + R, y: a.y }, { x: b.x - R, y: b.y });
              return (
                <motion.path
                  key={`${p}-${c.hash}`}
                  fill="none"
                  stroke={branchColor(c.color)}
                  strokeWidth={4}
                  strokeLinecap="round"
                  initial={{ pathLength: 0, d }}
                  animate={{ pathLength: 1, d }}
                  exit={{ pathLength: 0, opacity: 0 }}
                  transition={{ ...spring, pathLength: { duration: 0.45, ease: 'easeOut' } }}
                />
              );
            }),
          )}
        </AnimatePresence>

        <AnimatePresence>
          {ghost && (
            <motion.g
              key="ghost"
              initial={{ opacity: 0, x: ghost.x, y: ghost.y }}
              animate={{ opacity: 1, x: ghost.x, y: ghost.y }}
              exit={{ opacity: 0 }}
              transition={spring}
            >
              {!unborn && headAt && (
                <line
                  x1={headAt.x - ghost.x + R}
                  y1={0}
                  x2={-R}
                  y2={0}
                  stroke="#b9b0a3"
                  strokeWidth={3}
                  strokeDasharray="5 5"
                />
              )}
              {/* A waiting merge commit gets a second parent: the commit being merged in. */}
              {!unborn && mergeAt && (
                <line
                  x1={mergeAt.x - ghost.x + R}
                  y1={mergeAt.y - ghost.y}
                  x2={-R}
                  y2={0}
                  stroke={BRAND}
                  strokeWidth={waiting?.kind === 'merge' ? 3 : 2}
                  strokeDasharray={waiting?.kind === 'merge' ? '5 5' : '2 5'}
                  strokeLinecap="round"
                />
              )}
              <motion.circle
                r={R}
                fill="#fff"
                stroke="#8a837a"
                strokeWidth={2.5}
                strokeDasharray="5 4"
                animate={{ scale: [1, 1.12, 1] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              />
              <text
                y={R + 18}
                textAnchor="middle"
                fontSize={11}
                fill="#8a837a"
                fontFamily="var(--font-body)"
              >
                {unborn
                  ? g('firstCommit')
                  : !mergeAt
                    ? g('nextCommit')
                    : waiting?.kind === 'merge'
                      ? g('mergeCommit')
                      : waiting?.kind === 'revert'
                        ? g('revertCommit')
                        : g('copyCommit')}
              </text>
            </motion.g>
          )}
        </AnimatePresence>

        {/* A revert points back at the commit it undoes with a dotted arc below the lanes. */}
        <AnimatePresence initial={false}>
          {scene.commits.map((c) => {
            const a = c.reverts ? pos.get(c.reverts) : undefined;
            const b = pos.get(c.hash);
            if (!a || !b) return null;
            const dip = Math.max(a.y, b.y) + R + 34;
            const mid = (a.x + b.x) / 2;
            const d = `M ${a.x} ${a.y + R} C ${a.x} ${dip}, ${b.x} ${dip}, ${b.x} ${b.y + R + 4}`;
            return (
              <motion.g
                key={`revert-${c.hash}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.path
                  d={d}
                  fill="none"
                  stroke={BRAND}
                  strokeWidth={2}
                  strokeDasharray="2 5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                />
                <text
                  x={mid}
                  y={dip - 6}
                  textAnchor="middle"
                  fontSize={10}
                  fontFamily="var(--font-body)"
                  fill={BRAND}
                >
                  {g('undoes')}
                </text>
              </motion.g>
            );
          })}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {scene.commits.map((c) => (
            <CommitNode
              key={c.hash}
              commit={c}
              at={pos.get(c.hash)!}
              from={(() => {
                const origin = origins?.get(c.hash);
                return origin ? (pos.get(origin) ?? lastPos.current.get(origin)) : undefined;
              })()}
              isHead={c.hash === scene.head.hash}
              pending={pending?.has(c.hash)}
              pendingLabel={g('yourCommit')}
              bare={fit}
            />
          ))}
        </AnimatePresence>

        {/* Stems: tie each stack of labels to its commit, like flags on a pole. */}
        <AnimatePresence initial={false}>
          {[...labelsAt.entries()].map(([hash, list]) => {
            const p = pos.get(hash);
            if (!p) return null;
            const extra = scene.head.detached && scene.head.hash === hash ? 1 : 0;
            const tip = labelPoint(hash, list.length - 1 + extra).y;
            return (
              <motion.line
                key={`stem-${hash}`}
                x1={p.x}
                x2={p.x}
                y1={p.y - R}
                stroke={INK}
                strokeWidth={2.5}
                initial={{ y2: p.y - R, opacity: 0 }}
                animate={{ y2: tip, opacity: 1 }}
                exit={{ y2: p.y - R, opacity: 0 }}
                transition={spring}
              />
            );
          })}
          {unborn && ghost && (
            <motion.line
              key="stem-unborn"
              x1={ghost.x}
              x2={ghost.x}
              y1={ghost.y - R}
              y2={ghost.y - LABEL_OFFSET}
              stroke={INK}
              strokeWidth={2.5}
              strokeDasharray="4 3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {scene.branches.map((b) => {
            const index = labelsAt.get(b.hash)!.indexOf(b);
            const at = labelPoint(b.hash, index);
            return (
              <BranchLabel
                key={b.name}
                branch={b}
                at={at}
                current={!scene.head.detached && scene.head.branch === b.name}
                drop={pos.get(b.hash)!.y - at.y}
              />
            );
          })}
          {unborn && ghost && scene.head.branch && (
            <BranchLabel
              key={`unborn-${scene.head.branch}`}
              branch={{ name: scene.head.branch, color: 0 }}
              at={{ x: ghost.x, y: ghost.y - LABEL_OFFSET }}
              current
              drop={LABEL_OFFSET}
            />
          )}
        </AnimatePresence>

        {headPoint && <HeadMarker at={headPoint} detached={scene.head.detached} />}
      </svg>
    </div>
  );
}
