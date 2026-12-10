'use client';

import { MotionConfig } from 'motion/react';
import { CommitGraph } from '@/components/visualizer/CommitGraph';
import type { SceneModel } from '@/lib/scene';

/** The commit graph as it stands after an example, drawn like in the game. */
export function ExampleGraph({ scene, label }: { scene: SceneModel; label: string }) {
  const height = 150 + Math.max(1, scene.lanes.length) * 112;
  return (
    <MotionConfig reducedMotion="user">
      <figure className="hs-card hs-dots overflow-hidden" style={{ height }}>
        <figcaption className="sr-only">{label}</figcaption>
        <CommitGraph scene={scene} />
      </figure>
    </MotionConfig>
  );
}
