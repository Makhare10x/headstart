/**
 * Guided levels show the next command of the level's solution. The learner moves through the
 * list by typing each command; other commands in between are fine and simply don't count.
 */
const normalize = (line: string) => line.trim().replace(/\s+/g, ' ');

/** How many solution commands the learner has typed so far, in order. */
export function guideStep(solution: readonly string[], typed: readonly string[]): number {
  let next = 0;
  for (const line of typed) {
    if (next < solution.length && normalize(line) === normalize(solution[next] as string)) next++;
  }
  return next;
}

/** The command to show next, or `null` once every solution command has been typed. */
export function nextGuided(solution: readonly string[], typed: readonly string[]): string | null {
  return solution[guideStep(solution, typed)] ?? null;
}
