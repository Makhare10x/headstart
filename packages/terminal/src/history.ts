/**
 * Arrow-key command history, kept as plain data so it is easy to test and store.
 * `cursor === entries.length` means "editing a new line".
 */
export interface History {
  entries: string[];
  cursor: number;
  /** What the learner was typing before they pressed the up arrow. */
  draft: string;
}

export const MAX_HISTORY = 200;

export function createHistory(entries: string[] = []): History {
  return { entries, cursor: entries.length, draft: '' };
}

/** Adds a submitted line. Blank lines and repeats of the last line are skipped, like bash. */
export function pushHistory(history: History, line: string): History {
  const trimmed = line.trim();
  const last = history.entries[history.entries.length - 1];
  const entries =
    trimmed === '' || trimmed === last
      ? history.entries
      : [...history.entries, trimmed].slice(-MAX_HISTORY);
  return { entries, cursor: entries.length, draft: '' };
}

/** Up arrow: returns the new history and the line to show. */
export function historyUp(history: History, current: string): [History, string] {
  if (history.cursor === 0) return [history, history.entries[0] ?? current];
  const draft = history.cursor === history.entries.length ? current : history.draft;
  const cursor = history.cursor - 1;
  return [{ ...history, cursor, draft }, history.entries[cursor]!];
}

/** Down arrow: returns the new history and the line to show. */
export function historyDown(history: History, current: string): [History, string] {
  if (history.cursor >= history.entries.length) return [history, current];
  const cursor = history.cursor + 1;
  const line = cursor === history.entries.length ? history.draft : history.entries[cursor]!;
  return [{ ...history, cursor }, line];
}
