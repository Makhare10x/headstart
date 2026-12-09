import type { Commit, GitRepo, Hash, OutputColor, OutputSpan } from './types';

/**
 * The ASCII graph of `git log --graph`, ported from Git's `graph.c` (two-parent merges;
 * HEADstart never makes octopus merges). Feed commits in order with `update`, then read lines
 * with `nextLine` until `isFinished`.
 */

/** Git's default column colours: red, green, yellow, blue, magenta, cyan, then the same in bold. */
const BASE_COLORS: OutputColor[] = ['red', 'green', 'yellow', 'blue', 'magenta', 'cyan'];
const COLUMN_COLORS = 2 * BASE_COLORS.length;

interface Column {
  commit: Hash;
  /** Index into Git's 12 column colours. */
  color: number;
}

type State = 'padding' | 'commit' | 'post-merge' | 'collapsing';

export class LogGraph {
  private commit: Commit | null = null;
  private parents: Hash[] = [];
  private width = 0;
  private state: State = 'padding';
  private prevState: State = 'padding';
  private commitIndex = 0;
  private prevCommitIndex = 0;
  private mergeLayout = -1;
  private edgesAdded = 0;
  private prevEdgesAdded = 0;
  private columns: Column[] = [];
  private newColumns: Column[] = [];
  private mapping: number[] = [];
  private oldMapping: number[] = [];
  private defaultColor = COLUMN_COLORS - 1;

  constructor(private readonly repo: GitRepo) {}

  update(commit: Commit): void {
    this.commit = commit;
    this.parents = commit.parents.filter((p) => this.repo.commits[p] !== undefined);
    this.prevCommitIndex = this.commitIndex;
    this.updateColumns();
    // Like Git, keep prevState: the commit line looks at how the last commit's lines ended.
    this.state = 'commit';
  }

  isFinished(): boolean {
    return this.state === 'padding';
  }

  /** The next line of graph characters, padded to the graph's width. */
  nextLine(): OutputSpan[] {
    const line = new Line();
    switch (this.state) {
      case 'padding':
        this.paddingLine(line);
        break;
      case 'commit':
        this.commitLine(line);
        break;
      case 'post-merge':
        this.postMergeLine(line);
        break;
      case 'collapsing':
        this.collapsingLine(line);
        break;
    }
    return line.spans;
  }

  /** The blank line between two commits in the long format: the columns before this commit. */
  separatorLine(): OutputSpan[] {
    if (this.state !== 'commit') return this.nextLine();
    const line = new Line();
    for (const col of this.columns) line.column(col, '|').add(' ');
    this.padTo(line);
    this.prevState = 'padding';
    return line.spans;
  }

  private setState(state: State) {
    this.prevState = this.state;
    this.state = state;
  }

  private findColor(commit: Hash): number {
    return this.columns.find((c) => c.commit === commit)?.color ?? this.defaultColor;
  }

  private nextColor() {
    this.defaultColor = (this.defaultColor + 1) % COLUMN_COLORS;
  }

  private insertIntoNewColumns(commit: Hash, idx: number) {
    let i = this.newColumns.findIndex((c) => c.commit === commit);
    if (i < 0) {
      i = this.newColumns.length;
      this.newColumns.push({ commit, color: this.findColor(commit) });
    }
    let mappingIdx: number;
    if (this.parents.length > 1 && idx > -1 && this.mergeLayout === -1) {
      // The first parent of a merge: lean the merge line left or right.
      const dist = idx - i;
      const shift = dist > 1 ? 2 * dist - 3 : 1;
      this.mergeLayout = dist > 0 ? 0 : 1;
      this.edgesAdded = this.parents.length + this.mergeLayout - 2;
      mappingIdx = this.width + (this.mergeLayout - 1) * shift;
      this.width += 2 * this.mergeLayout;
    } else if (this.edgesAdded > 0 && i === this.mapping[this.width - 2]) {
      // A merge's new edge joins the column right next to it straight away.
      mappingIdx = this.width - 2;
      this.edgesAdded = -1;
    } else {
      mappingIdx = this.width;
      this.width += 2;
    }
    this.mapping[mappingIdx] = i;
  }

  private updateColumns() {
    this.columns = this.newColumns;
    this.newColumns = [];
    const maxNewColumns = this.columns.length + this.parents.length;
    this.mapping = new Array<number>(2 * maxNewColumns).fill(-1);
    this.width = 0;
    this.prevEdgesAdded = this.edgesAdded;
    this.edgesAdded = 0;

    const commit = this.commit!.hash;
    let seenThis = false;
    let inColumns = true;
    for (let i = 0; i <= this.columns.length; i++) {
      let colCommit: Hash;
      if (i === this.columns.length) {
        if (seenThis) break;
        inColumns = false;
        colCommit = commit;
      } else {
        colCommit = this.columns[i]!.commit;
      }
      if (colCommit === commit) {
        seenThis = true;
        this.commitIndex = i;
        this.mergeLayout = -1;
        for (const parent of this.parents) {
          if (this.parents.length > 1 || !inColumns) this.nextColor();
          this.insertIntoNewColumns(parent, i);
        }
        if (this.parents.length === 0) this.width += 2;
      } else {
        this.insertIntoNewColumns(colCommit, -1);
      }
    }
    let size = this.mapping.length;
    while (size > 1 && this.mapping[size - 1]! < 0) size--;
    this.mapping.length = size;
  }

  private isMappingCorrect(): boolean {
    return this.mapping.every((target, i) => target < 0 || target === Math.floor(i / 2));
  }

  private padTo(line: Line) {
    line.add(' '.repeat(Math.max(0, this.width - line.length)));
  }

  /** The columns of this row: the old ones, plus the commit's own when it starts a new one. */
  private rowColumns(): (Column | null)[] {
    const commit = this.commit!.hash;
    const row: (Column | null)[] = [...this.columns];
    if (!this.columns.some((c) => c.commit === commit)) row.push(null);
    return row;
  }

  private paddingLine(line: Line) {
    for (const col of this.newColumns) line.column(col, '|').add(' ');
    this.padTo(line);
  }

  private commitLine(line: Line) {
    const commit = this.commit!.hash;
    let seenThis = false;
    this.rowColumns().forEach((col, i) => {
      if (col === null || col.commit === commit) {
        seenThis = true;
        line.add('*');
      } else if (seenThis && this.edgesAdded > 1) {
        line.column(col, '\\');
      } else if (seenThis && this.edgesAdded === 1) {
        // After a merge that leaned right, keep the incoming line leaning too.
        const lean =
          this.prevState === 'post-merge' && this.prevEdgesAdded > 0 && this.prevCommitIndex < i;
        line.column(col, lean ? '\\' : '|');
      } else if (
        this.prevState === 'collapsing' &&
        this.oldMapping[2 * i + 1] === i &&
        this.mapping[2 * i]! < i
      ) {
        line.column(col, '/');
      } else {
        line.column(col, '|');
      }
      line.add(' ');
    });
    this.padTo(line);
    if (this.parents.length > 1) this.setState('post-merge');
    else if (this.isMappingCorrect()) this.setState('padding');
    else this.setState('collapsing');
  }

  private postMergeLine(line: Line) {
    const commit = this.commit!.hash;
    const firstParent = this.parents[0];
    const mergeChars = ['/', '|', '\\'];
    let seenThis = false;
    let parentCol: Column | null = null;
    this.rowColumns().forEach((col, i) => {
      if (col === null || col.commit === commit) {
        seenThis = true;
        let idx = this.mergeLayout;
        this.parents.forEach((parent, j) => {
          const parCol = this.newColumns.find((c) => c.commit === parent)!;
          line.column(parCol, mergeChars[idx]!);
          if (idx === 2) {
            if (this.edgesAdded > 0 || j < this.parents.length - 1) line.add(' ');
          } else {
            idx++;
          }
        });
        if (this.edgesAdded === 0) line.add(' ');
      } else if (seenThis) {
        line.column(col, this.edgesAdded > 0 ? '\\' : '|').add(' ');
      } else {
        line.column(col, '|');
        if (this.mergeLayout !== 0 || i !== this.commitIndex - 1) {
          if (parentCol) line.column(parentCol, '_');
          else line.add(' ');
        }
      }
      if (col && col.commit === firstParent) parentCol = col;
    });
    this.padTo(line);
    this.setState(this.isMappingCorrect() ? 'padding' : 'collapsing');
  }

  private collapsingLine(line: Line) {
    const size = this.mapping.length;
    this.oldMapping = this.mapping;
    this.mapping = new Array<number>(size).fill(-1);
    let horizontalEdge = -1;
    let horizontalTarget = -1;
    let usedHorizontal = false;

    for (let i = 0; i < size; i++) {
      const target = this.oldMapping[i]!;
      if (target < 0) continue;
      if (target * 2 === i) {
        this.mapping[i] = target;
      } else if (this.mapping[i - 1]! < 0) {
        // Nothing to the left: move one step left.
        this.mapping[i - 1] = target;
        if (horizontalEdge === -1) {
          horizontalEdge = i;
          horizontalTarget = target;
          for (let j = target * 2 + 3; j < i - 2; j += 2) this.mapping[j] = target;
        }
      } else if (this.mapping[i - 1] === target) {
        // Joins the line on its left, which goes to the same commit.
      } else {
        // Crosses the line on its left.
        this.mapping[i - 2] = target;
        if (horizontalEdge === -1) {
          horizontalTarget = target;
          horizontalEdge = i - 1;
          for (let j = target * 2 + 3; j < i - 2; j += 2) this.mapping[j] = target;
        }
      }
    }
    this.oldMapping = [...this.mapping];
    if (this.mapping[this.mapping.length - 1]! < 0) this.mapping.length -= 1;

    for (let i = 0; i < this.mapping.length; i++) {
      const target = this.mapping[i]!;
      const col = this.newColumns[target];
      if (target < 0 || !col) {
        line.add(' ');
      } else if (target * 2 === i) {
        line.column(col, '|');
      } else if (target === horizontalTarget && i !== horizontalEdge - 1) {
        if (i !== target * 2 + 3) this.mapping[i] = -1;
        usedHorizontal = true;
        line.column(col, '_');
      } else {
        if (usedHorizontal && i < horizontalEdge) this.mapping[i] = -1;
        line.column(col, '/');
      }
    }
    this.padTo(line);
    if (this.isMappingCorrect()) this.setState('padding');
  }
}

/** Builds one line of coloured characters. */
class Line {
  readonly spans: OutputSpan[] = [];
  length = 0;

  add(text: string): this {
    if (text === '') return this;
    const last = this.spans[this.spans.length - 1];
    if (last && last.color === undefined) last.text += text;
    else this.spans.push({ text });
    this.length += text.length;
    return this;
  }

  column(col: Column, char: string): this {
    const color = BASE_COLORS[col.color % BASE_COLORS.length]!;
    this.spans.push(
      col.color >= BASE_COLORS.length ? { text: char, color, bold: true } : { text: char, color },
    );
    this.length += 1;
    return this;
  }
}

/**
 * Git's order for `--graph` (`--topo-order`): no commit before all of its children, and each
 * line of history kept together instead of mixed by date.
 */
export function graphOrder(repo: GitRepo, byDate: Commit[]): Commit[] {
  const indegree = new Map<Hash, number>();
  for (const c of byDate) indegree.set(c.hash, 1);
  for (const c of byDate) {
    for (const p of c.parents) {
      if (indegree.has(p)) indegree.set(p, indegree.get(p)! + 1);
    }
  }
  // A stack, filled so that the newest tip comes out first.
  const stack = byDate.filter((c) => indegree.get(c.hash) === 1).reverse();
  const out: Commit[] = [];
  while (stack.length > 0) {
    const commit = stack.pop()!;
    for (const p of commit.parents) {
      const n = indegree.get(p);
      if (!n) continue;
      indegree.set(p, n - 1);
      if (n - 1 === 1) stack.push(repo.commits[p]!);
    }
    out.push(commit);
  }
  return out;
}
