import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { routing } from '../i18n/routing';
import en from '../messages/en.json';
import ka from '../messages/ka.json';

/** Every message with its dotted key, so the two languages can be compared. */
function leaves(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
}

/** The ICU arguments and rich-text tags a message uses, like `count` or `<cmd>`. */
function slots(text: string): string[] {
  const args = [...text.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]!);
  const tags = [...text.matchAll(/<(\w+)>/g)].map((m) => `<${m[1]}>`);
  return [...new Set([...args, ...tags])].sort();
}

const MESSAGES = { en, ka } as const;

describe('messages', () => {
  it('Georgian has every English message, with the same arguments and tags', () => {
    const kaTexts = new Map(leaves(ka));
    for (const [key, text] of leaves(en)) {
      expect(kaTexts.has(key), `missing ${key}`).toBe(true);
      expect(slots(kaTexts.get(key)!), key).toEqual(slots(text));
    }
    expect(leaves(ka).length).toBe(leaves(en).length);
  });

  it('every message formats in every language', () => {
    for (const locale of routing.locales) {
      const t = createTranslator({ locale, messages: MESSAGES[locale] });
      const translate = t as unknown as {
        (key: string, values?: Record<string, unknown>): string;
        rich: (key: string, values?: Record<string, unknown>) => unknown;
      };
      for (const [key, text] of leaves(MESSAGES[locale])) {
        const values = Object.fromEntries(
          slots(text).map((s) => (s.startsWith('<') ? [s.slice(1, -1), () => 'x'] : [s, 2])),
        );
        const hasTags = slots(text).some((s) => s.startsWith('<'));
        const out = hasTags ? translate.rich(key, values) : translate(key, values);
        expect(out, `${locale} ${key}`).toBeTruthy();
        expect(JSON.stringify(out), `${locale} ${key}`).not.toContain(key);
      }
    }
  });

  it('Georgian uses Georgian quotes and no long dashes', () => {
    for (const [key, text] of leaves(ka)) {
      expect(text, key).not.toMatch(/—/);
      expect(text, key).not.toMatch(/"[^"]*[ა-ჿ][^"]*"/);
    }
  });

  it('picks English plural forms', () => {
    const t = createTranslator({ locale: 'en', messages: en, namespace: 'game' });
    expect(t('complete', { count: 1, par: 3 })).toBe('Level complete in 1 command (par 3)');
    expect(t('complete', { count: 4, par: 3 })).toBe('Level complete in 4 commands (par 3)');
  });
});

describe('routing', () => {
  it('speaks Georgian first and remembers the choice in hs-lang', () => {
    expect(routing.locales).toEqual(['ka', 'en']);
    expect(routing.defaultLocale).toBe('ka');
    expect(routing.localeCookie).toMatchObject({ name: 'hs-lang' });
  });
});
