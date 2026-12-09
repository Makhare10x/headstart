export interface Token {
  value: string;
  /** True when any part of the token was quoted, so `">"` is text, not a redirect. */
  quoted: boolean;
}

export type TokenizeResult = { ok: true; tokens: Token[] } | { ok: false; error: string };

/**
 * Splits a command line the way a POSIX shell would, for the subset HEADstart needs:
 * whitespace separation, single quotes, double quotes with backslash escapes,
 * and `>` / `>>` redirects (also when written without spaces, as in `echo hi>a.txt`).
 */
export function tokenize(input: string): TokenizeResult {
  const tokens: Token[] = [];
  let current = '';
  let quoted = false;
  let inToken = false;
  let i = 0;

  const push = () => {
    if (inToken) tokens.push({ value: current, quoted });
    current = '';
    quoted = false;
    inToken = false;
  };

  while (i < input.length) {
    const ch = input[i]!;
    if (ch === ' ' || ch === '\t' || ch === '\n') {
      push();
      i++;
    } else if (ch === '>') {
      push();
      if (input[i + 1] === '>') {
        tokens.push({ value: '>>', quoted: false });
        i += 2;
      } else {
        tokens.push({ value: '>', quoted: false });
        i++;
      }
    } else if (ch === "'") {
      const end = input.indexOf("'", i + 1);
      if (end === -1) return { ok: false, error: "unexpected end of input: missing closing '" };
      current += input.slice(i + 1, end);
      quoted = true;
      inToken = true;
      i = end + 1;
    } else if (ch === '"') {
      i++;
      let closed = false;
      while (i < input.length) {
        const c = input[i]!;
        if (c === '"') {
          closed = true;
          i++;
          break;
        }
        if (c === '\\' && i + 1 < input.length && '"\\$`'.includes(input[i + 1]!)) {
          current += input[i + 1];
          i += 2;
        } else {
          current += c;
          i++;
        }
      }
      if (!closed) return { ok: false, error: 'unexpected end of input: missing closing "' };
      quoted = true;
      inToken = true;
    } else if (ch === '\\' && i + 1 < input.length) {
      current += input[i + 1];
      inToken = true;
      i += 2;
    } else {
      current += ch;
      inToken = true;
      i++;
    }
  }
  push();
  return { ok: true, tokens };
}
