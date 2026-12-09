'use client';

import dynamic from 'next/dynamic';
import { useSyncExternalStore } from 'react';
import { describeScene, type SceneModel } from '@/lib/scene';
import { Graph2D } from './Graph2D';

const Scene3D = dynamic(() => import('./Scene3D'), {
  ssr: false,
  loading: () => <p className="p-4 text-sm text-text-secondary">Loading the 3D view…</p>,
});

export type ViewMode = 'auto' | '3d' | '2d';

/** True when the 3D view would be slow or unwelcome: reduced motion, no WebGL, or a weak device. */
function prefersFlatView(): boolean {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  const nav = navigator as Navigator & { deviceMemory?: number };
  if ((nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2) return true;
  try {
    const canvas = document.createElement('canvas');
    return !(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return true;
  }
}

const noop = () => () => {};

export function Visualizer({ scene, mode }: { scene: SceneModel; mode: ViewMode }) {
  // Decided on the client only; the server renders the flat view.
  const autoFlat = useSyncExternalStore(noop, prefersFlatView, () => true);
  const flat = mode === '2d' || (mode === 'auto' && autoFlat);

  return (
    <div className="relative h-full min-h-[320px] w-full">
      <p className="sr-only" aria-live="polite">
        {describeScene(scene)}
      </p>
      <div aria-hidden={!flat ? true : undefined} className="h-full w-full">
        {flat ? <Graph2D scene={scene} /> : <Scene3D scene={scene} />}
      </div>
    </div>
  );
}
