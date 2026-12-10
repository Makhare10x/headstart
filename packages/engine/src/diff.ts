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

/** One line of a line diff: kept (` `), removed (`-`) or added (`+`). */
export interface DiffOp {
  kind: ' ' | '-' | '+';
  /** The line with its newline, if it has one. */
  line: string;
}

/** Lines with their newlines kept, so `x` and `x\n` differ, as they do for Git. */
export function rawLines(text: string): string[] {
  return text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
}

/**
 * A shortest edit script from `a` to `b`. Inside each changed block the removed lines come
 * before the added lines, the way `git diff` prints them.
 */
export function diffLines(a: string[], b: string[]): DiffOp[] {
  // table[i][j]: longest common subsequence of a[i..] and b[j..].
  const table = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    const row = table[i]!;
    const next = table[i + 1]!;
    for (let j = b.length - 1; j >= 0; j--) {
      row[j] = a[i] === b[j] ? next[j + 1]! + 1 : Math.max(next[j]!, row[j + 1]!);
    }
  }

  // Git picks between equally short diffs with extra heuristics; this walk agrees with it
  // except where a repeated line could be matched in more than one place.
  const ops: DiffOp[] = [];
  let removed: DiffOp[] = [];
  let added: DiffOp[] = [];
  const flush = () => {
    ops.push(...removed, ...added);
    removed = [];
    added = [];
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      flush();
      ops.push({ kind: ' ', line: a[i]! });
      i++;
      j++;
    } else if (j >= b.length || (i < a.length && table[i + 1]![j]! >= table[i]![j + 1]!)) {
      removed.push({ kind: '-', line: a[i++]! });
    } else {
      added.push({ kind: '+', line: b[j++]! });
    }
  }
  flush();
  return ops;
}

export interface Hunk {
  /** The `@@ -1,3 +1,4 @@` part. */
  range: string;
  /** The nearest earlier line that looks like a heading, shown after the range like Git does. */
  context: string;
  ops: DiffOp[];
}

const formatRange = (first: number, count: number): string =>
  count === 1 ? `${first + 1}` : count === 0 ? `${first},0` : `${first + 1},${count}`;

/** Git's default heading rule: a line that starts with a letter, `_` or `$`. */
function headingBefore(lines: string[], index: number): string {
  for (let i = index - 1; i >= 0; i--) {
    const line = lines[i]!.replace(/\n$/, '');
    if (/^[A-Za-z_$]/.test(line)) return line.slice(0, 80).trimEnd();
  }
  return '';
}

/** The hunks `git diff` prints, with `context` unchanged lines around each change. */
export function buildHunks(before: string, after: string, context = 3): Hunk[] {
  const oldLines = rawLines(before);
  const ops = diffLines(oldLines, rawLines(after));

  // Line numbers (0-based) in the old and new file at the start of each op.
  const oldAt: number[] = [];
  const newAt: number[] = [];
  let o = 0;
  let n = 0;
  for (const op of ops) {
    oldAt.push(o);
    newAt.push(n);
    if (op.kind !== '+') o++;
    if (op.kind !== '-') n++;
  }

  const changes = ops.flatMap((op, i) => (op.kind === ' ' ? [] : [i]));
  const hunks: Hunk[] = [];
  let k = 0;
  while (k < changes.length) {
    const start = Math.max(0, changes[k]! - context);
    let last = changes[k]!;
    // Changes separated by at most 2 × context unchanged lines share one hunk.
    while (k + 1 < changes.length && changes[k + 1]! - last - 1 <= context * 2)
      last = changes[++k]!;
    k++;
    const end = Math.min(ops.length, last + context + 1);
    const slice = ops.slice(start, end);
    const oldCount = slice.filter((op) => op.kind !== '+').length;
    const newCount = slice.filter((op) => op.kind !== '-').length;
    hunks.push({
      range: `@@ -${formatRange(oldAt[start]!, oldCount)} +${formatRange(newAt[start]!, newCount)} @@`,
      context: headingBefore(oldLines, oldAt[start]!),
      ops: slice,
    });
  }
  return hunks;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Git's summary line, like ` 2 files changed, 3 insertions(+), 1 deletion(-)`. */
export function changeSummary(files: number, counts: LineCounts): string {
  let summary = ` ${plural(files, 'file')} changed`;
  if (files === 0) return summary;
  const { insertions, deletions } = counts;
  if (insertions > 0 || deletions === 0) summary += `, ${plural(insertions, 'insertion')}(+)`;
  if (deletions > 0 || insertions === 0) summary += `, ${plural(deletions, 'deletion')}(-)`;
  return summary;
}

export interface StatEntry extends LineCounts {
  path: string;
}

/**
 * The `--stat` rows `git merge` prints, like ` notes.txt | 3 ++-`, for an 80-column
 * terminal; `changeSummary` gives the line after them. Bars shrink the way Git's do when
 * they would not fit.
 */
export function diffStat(entries: StatEntry[]): { text: string; plus: string; minus: string }[] {
  const width = 80;
  const nameWidth = Math.max(0, ...entries.map((e) => e.path.length));
  const maxChange = Math.max(0, ...entries.map((e) => e.insertions + e.deletions));
  const numberWidth = String(maxChange).length;
  let graphWidth = maxChange;
  if (nameWidth + numberWidth + 6 + graphWidth > width) {
    const limit = Math.floor((width * 3) / 8) - numberWidth - 6;
    if (graphWidth > limit) graphWidth = Math.max(6, limit);
  }
  const scale = (n: number) =>
    maxChange > graphWidth && n > 0 ? 1 + Math.floor((n * (graphWidth - 1)) / maxChange) : n;
  return entries.map((e) => {
    const total = e.insertions + e.deletions;
    let plus = scale(e.insertions);
    let minus = scale(e.deletions);
    if (maxChange > graphWidth) {
      // Git scales the total first and splits it, so bars never exceed the graph width.
      const scaledTotal = scale(total);
      plus = Math.min(plus, scaledTotal);
      minus = scaledTotal - plus;
    }
    const text = ` ${e.path.padEnd(nameWidth)} | ${String(total).padStart(numberWidth)}${total > 0 ? ' ' : ''}`;
    return { text, plus: '+'.repeat(plus), minus: '-'.repeat(minus) };
  });
}
