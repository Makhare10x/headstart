export interface LineCounts {
  insertions: number;
  deletions: number;
}

export function splitLines(text: string): string[] {
  if (text === '') return [];
  const lines = text.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  return lines;
}

/** Length of the longest common subsequence of two line lists. */
function lcsLength(a: string[], b: string[]): number {
  let prev = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const row = new Array<number>(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) {
      row[j] = a[i - 1] === b[j - 1] ? prev[j - 1]! + 1 : Math.max(prev[j]!, row[j - 1]!);
    }
    prev = row;
  }
  return prev[b.length]!;
}

/** Lines added and removed going from `before` to `after`, as `git commit` reports them. */
export function countLineChanges(before: string, after: string): LineCounts {
  const a = splitLines(before);
  const b = splitLines(after);
  const common = lcsLength(a, b);
  return { insertions: b.length - common, deletions: a.length - common };
}
