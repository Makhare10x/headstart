'use client';

import { useSyncExternalStore } from 'react';
import { EMPTY_PROGRESS, loadProgress, type Progress, subscribeProgress } from './progress';

/**
 * The saved progress, kept in sync across components and tabs. The server (and the first
 * client render) sees no progress, so the page hydrates cleanly and then fills in.
 */
export function useProgress(): Progress {
  return useSyncExternalStore(subscribeProgress, loadProgress, () => EMPTY_PROGRESS);
}
