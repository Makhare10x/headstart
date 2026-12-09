import { describe, expect, it } from 'vitest';
import { negotiateLocale } from '../i18n/config';
import { en } from '../i18n/dictionaries/en';
import { ka } from '../i18n/dictionaries/ka';
import { format, plural, splitTemplate } from '../i18n/format';

/** Every leaf string with its path, so the two dictionaries can be compared. */
function leaves(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([k, v]) => leaves(v, `${path}.${k}`));
}
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('dictionaries', () => {
  it('Georgian has every English text, with the same placeholders', () => {
    const kaTexts = new Map(leaves(ka));
    for (const [path, text] of leaves(en)) {
      expect(kaTexts.has(path), `missing ${path}`).toBe(true);
      expect(placeholders(kaTexts.get(path)!), path).toEqual(placeholders(text));
    }
  });

  it('Georgian uses Georgian quotes and no long dashes', () => {
    for (const [path, text] of leaves(ka)) {
      expect(text, path).not.toMatch(/—/);
      expect(text, path).not.toMatch(/"[^"]*[ა-ჿ][^"]*"/);
    }
  });
});

describe('format helpers', () => {
  it('fills placeholders and picks plural forms', () => {
    expect(format('Level {id}', { id: '1.1' })).toBe('Level 1.1');
    expect(format('{missing} stays')).toBe('{missing} stays');
    expect(plural(1, en.game.commands)).toBe('command');
    expect(plural(3, en.game.commands)).toBe('commands');
  });

  it('splits rich templates', () => {
    expect(splitTemplate('Type {cmd} now')).toEqual([
      { text: 'Type ' },
      { text: '{cmd}', key: 'cmd' },
      { text: ' now' },
    ]);
  });
});

describe('negotiateLocale', () => {
  it('follows the browser, falling back to Georgian', () => {
    expect(negotiateLocale('en-US,en;q=0.9')).toBe('en');
    expect(negotiateLocale('ka-GE,ka;q=0.9,en;q=0.8')).toBe('ka');
    expect(negotiateLocale('ru,en;q=0.5')).toBe('en');
    expect(negotiateLocale('ru')).toBe('ka');
    expect(negotiateLocale('en;q=0.3,ka;q=0.8')).toBe('ka');
    expect(negotiateLocale(null)).toBe('ka');
  });
});
