import type { FileState } from '@/lib/scene';

/** 10x accent colours used for Git file states and scene parts. */
export const FILE_COLORS: Record<FileState, string> = {
  untracked: '#999999',
  modified: '#fc8450',
  deleted: '#ff2257',
  staged: '#33ff63',
  committed: '#509ffc',
};

export const COMMIT_COLOR = '#509ffc';
export const HEAD_COLOR = '#ff2257';
export const DETACHED_COLOR = '#fcd451';
export const PLATFORM_COLOR = '#2e2e2e';
export const LANE_COLORS = ['#509ffc', '#44b295', '#8193f8', '#fcb750', '#ed1e78', '#7250fc'];
