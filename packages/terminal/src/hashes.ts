/**
 * Commit hashes in terminal output, so the learner can tap one instead of typing it. A hash is
 * 7 to 40 hexadecimal characters standing alone, with at least one digit, so ordinary words made
 * of the letters a to f (like "faced") are left alone.
 */
const HASH = /(?<![\w-])(?=[0-9a-f]*\d)[0-9a-f]{7,40}(?![\w-])/g;

export type HashPart = string | { hash: string };

/** Splits text into plain pieces and hashes, in order. Joined back, they give the same text. */
export function splitHashes(text: string): HashPart[] {
  const parts: HashPart[] = [];
  let last = 0;
  for (const match of text.matchAll(HASH)) {
    const at = match.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    parts.push({ hash: match[0] });
    last = at + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** The input line after tapping a hash: added at the end, with a space when needed. */
export function insertHash(line: string, hash: string): string {
  if (line === '' || line.endsWith(' ')) return `${line}${hash}`;
  return `${line} ${hash}`;
}
