import { execute, type RepoState } from '@headstart/engine';
import type { Level } from '@headstart/levels';
import { startState } from '@/lib/game-store';
import { buildScene, type SceneModel } from '@/lib/scene';

export interface GoalPreview {
  /** The graph once the level is solved. */
  scene: SceneModel;
  /** Commits the learner still has to make: in the goal, not at the start. */
  pending: ReadonlySet<string>;
}

/** What the graph shows: commits, their parents, branches and HEAD. Files are left out. */
function graphShape(scene: SceneModel): string {
  return JSON.stringify([
    scene.initialized,
    scene.commits.map((c) => [c.hash, c.parents]),
    scene.branches.map((b) => [b.name, b.hash]),
    scene.head,
    // A waiting merge draws its commit-to-be, so finishing or aborting it changes the picture.
    scene.merge !== null,
  ]);
}

/**
 * The goal picture for a level: the graph after its known solution. `null` when solving the
 * level leaves the graph as it was (levels about files and staging), so there is nothing to show.
 */
export function goalPreview(level: Level): GoalPreview | null {
  const start = startState(level.start.files, level.start.setup);
  let goal: RepoState = start;
  for (const line of level.solution) goal = execute(goal, line).state;
  const before = buildScene(start);
  const scene = buildScene(goal);
  if (graphShape(before) === graphShape(scene)) return null;
  const known = new Set(Object.keys(start.git?.commits ?? {}));
  return {
    scene,
    pending: new Set(scene.commits.filter((c) => !known.has(c.hash)).map((c) => c.hash)),
  };
}
