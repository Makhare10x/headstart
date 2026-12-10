import { diffLines, rawLines } from './diff';

export interface Merge3Result {
  /** The merged text, with conflict markers where both sides changed the same lines. */
  text: string;
  /** Number of conflict blocks; 0 means a clean merge. */
  conflicts: number;
}

/** For each line of `base`, its position in `other` when the line was kept, else -1. */
function matches(base: string[], other: string[]): number[] {
  const at = new Array<number>(base.length).fill(-1);
  let i = 0;
  let j = 0;
  for (const op of diffLines(base, other)) {
    if (op.kind === ' ') at[i++] = j++;
    else if (op.kind === '-') i++;
    else j++;
  }
  return at;
}

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** A conflict side must end with a newline so the next marker starts on its own line. */
const closed = (lines: string[]) =>
  lines.length > 0 && !lines[lines.length - 1]!.endsWith('\n')
    ? [...lines.slice(0, -1), `${lines[lines.length - 1]}\n`]
    : lines;

/**
 * A line-based three-way merge, like Git's default (`diff3` chunks with "zealous" trimming).
 * Lines both sides kept stay; a block changed on one side takes that side; a block changed the
 * same way on both sides is taken once; anything else becomes a conflict between
 * `<<<<<<< ours` and `>>>>>>> theirs`. Changes on neighbouring lines conflict, as in Git
 * (checked against `git merge-file`).
 */
export function merge3(
  baseText: string,
  oursText: string,
  theirsText: string,
  labels: { ours: string; theirs: string },
): Merge3Result {
  const base = rawLines(baseText);
  const ours = rawLines(oursText);
  const theirs = rawLines(theirsText);
  const inOurs = matches(base, ours);
  const inTheirs = matches(base, theirs);

  const out: string[] = [];
  let conflicts = 0;

  const resolve = (b: string[], o: string[], t: string[]) => {
    if (same(o, b)) out.push(...t);
    else if (same(t, b) || same(o, t)) out.push(...o);
    else {
      // Lines both sides agree on at the edges stay outside the markers.
      let head = 0;
      while (head < o.length && head < t.length && o[head] === t[head]) head++;
      let tail = 0;
      while (
        tail < o.length - head &&
        tail < t.length - head &&
        o[o.length - 1 - tail] === t[t.length - 1 - tail]
      )
        tail++;
      out.push(...o.slice(0, head));
      out.push(`<<<<<<< ${labels.ours}\n`, ...closed(o.slice(head, o.length - tail)));
      out.push('=======\n', ...closed(t.slice(head, t.length - tail)));
      out.push(`>>>>>>> ${labels.theirs}\n`, ...o.slice(o.length - tail));
      conflicts++;
    }
  };

  let i = 0;
  let o = 0;
  let t = 0;
  while (true) {
    // The next base line that both sides kept is a stable point.
    let k = i;
    while (k < base.length && (inOurs[k]! < 0 || inTheirs[k]! < 0)) k++;
    if (k === base.length) {
      resolve(base.slice(i), ours.slice(o), theirs.slice(t));
      break;
    }
    const oEnd = inOurs[k]!;
    const tEnd = inTheirs[k]!;
    if (k > i || oEnd > o || tEnd > t) {
      resolve(base.slice(i, k), ours.slice(o, oEnd), theirs.slice(t, tEnd));
    }
    out.push(base[k]!);
    i = k + 1;
    o = oEnd + 1;
    t = tEnd + 1;
  }
  return { text: out.join(''), conflicts };
}

/** True when the text still holds a conflict block written by `merge3`. */
export function hasConflictMarkers(text: string): boolean {
  return /^<<<<<<< .*\n[\s\S]*^=======\n[\s\S]*^>>>>>>> /m.test(text);
}
