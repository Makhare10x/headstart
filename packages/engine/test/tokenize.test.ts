import { describe, expect, it } from 'vitest';
import { tokenize } from '../src/index';

const values = (input: string) => {
  const result = tokenize(input);
  if (!result.ok) throw new Error(result.error);
  return result.tokens.map((t) => t.value);
};

describe('tokenize', () => {
  it('splits on whitespace', () => {
    expect(values('git   add  a.txt')).toEqual(['git', 'add', 'a.txt']);
  });

  it('keeps quoted text together', () => {
    expect(values('git commit -m "First commit"')).toEqual(['git', 'commit', '-m', 'First commit']);
    expect(values("git commit -m 'It works'")).toEqual(['git', 'commit', '-m', 'It works']);
    expect(values('echo "say \\"hi\\""')).toEqual(['echo', 'say "hi"']);
  });

  it('joins quoted and unquoted parts of one word', () => {
    expect(values('echo pre"fix"post')).toEqual(['echo', 'prefixpost']);
  });

  it('keeps empty quoted strings', () => {
    expect(values('git commit -m ""')).toEqual(['git', 'commit', '-m', '']);
  });

  it('separates redirects even without spaces', () => {
    expect(values('echo hi>a.txt')).toEqual(['echo', 'hi', '>', 'a.txt']);
    expect(values('echo hi >> a.txt')).toEqual(['echo', 'hi', '>>', 'a.txt']);
  });

  it('marks a quoted > as text', () => {
    const result = tokenize('echo ">"');
    expect(result.ok && result.tokens[1]).toEqual({ value: '>', quoted: true });
  });

  it('reports a missing closing quote', () => {
    expect(tokenize('git commit -m "oops').ok).toBe(false);
    expect(tokenize("echo 'oops").ok).toBe(false);
  });
});
