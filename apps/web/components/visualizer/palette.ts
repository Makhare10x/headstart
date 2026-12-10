import type { WorkState } from '@/lib/scene';

/** Branch colours (strong, for nodes and lines) by palette slot. The last slot is detached HEAD. */
export const BRANCH_COLORS = [
  '#3d8ef0',
  '#1f9d7c',
  '#7250fc',
  '#ee7a2f',
  '#ed1e78',
  '#c79a00',
  '#8a837a',
];
/** Soft tints of the same colours, for branch labels. */
export const BRANCH_SOFT = [
  '#e1eefe',
  '#dcf4ec',
  '#ebe5ff',
  '#fee9da',
  '#fde0ee',
  '#fff4cc',
  '#efebe5',
];

export const INK = '#1b1a1f';
export const BRAND = '#ce2a4c';

export const branchColor = (slot: number) => BRANCH_COLORS[slot % BRANCH_COLORS.length]!;
export const branchSoft = (slot: number) => BRANCH_SOFT[slot % BRANCH_SOFT.length]!;

/** Badge colours for each working-copy state; `clean` shows no badge. Labels come from the dictionary. */
export const WORK_BADGE_CLASS: Record<Exclude<WorkState, 'clean'>, string> = {
  untracked: 'bg-sunken text-ink-soft',
  modified: 'bg-orange-soft text-orange',
  deleted: 'bg-brand-soft text-brand',
  conflict: 'bg-brand text-white',
};
