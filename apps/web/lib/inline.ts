/** A piece of a docs sentence: plain text, `code`, **bold**, or a [link](target); see `docHref`. */
export type InlinePart =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'link'; text: string; target: string };

const PATTERN = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Splits docs text into parts. Markup does not nest; anything unmatched stays text. */
export function parseInline(source: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const m of source.matchAll(PATTERN)) {
    if (m.index > last) parts.push({ kind: 'text', text: source.slice(last, m.index) });
    if (m[1] !== undefined) parts.push({ kind: 'code', text: m[1] });
    else if (m[2] !== undefined) parts.push({ kind: 'bold', text: m[2] });
    else parts.push({ kind: 'link', text: m[3]!, target: m[4]! });
    last = m.index + m[0].length;
  }
  if (last < source.length) parts.push({ kind: 'text', text: source.slice(last) });
  return parts;
}

/**
 * Where a docs link goes: a bare slug is a concept page (`staging` -> /ka/docs/staging); a target
 * starting with `/` is a path inside the language (`/commands/git-add` -> /ka/commands/git-add).
 */
export const docHref = (target: string, lang: string): string =>
  target.startsWith('/') ? `/${lang}${target}` : `/${lang}/docs/${target}`;

/** The text a reader sees, without markup. */
export const plainText = (source: string): string =>
  parseInline(source)
    .map((p) => p.text)
    .join('');
