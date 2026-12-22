import { describe, expect, it } from 'vitest';
import { lessons, levels, stories, untranslatedTerms } from '../src/index';

/** Every Georgian string in a value, with where it sits. */
function strings(value: unknown, path: string): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((v, i) => strings(v, `${path}/${i}`));
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => strings(v, `${path}/${k}`));
  }
  return [];
}

describe('Georgian Git terms', () => {
  it('finds English terms and old forms in prose, but not in commands or brackets', () => {
    expect(untranslatedTerms('შენახულია stash-ში')).toEqual(['stash']);
    expect(untranslatedTerms('ყველა სნეპშოტი')).toEqual(['სნეპშოტ']);
    expect(untranslatedTerms('გადანახვა (stash) ცარიელია. გაუშვი git stash pop.')).toEqual([]);
    expect(untranslatedTerms('გამოიყენე `git reset --hard` ან --soft')).toEqual([]);
    expect(untranslatedTerms('Plain English stash text')).toEqual([]);
    expect(
      untranslatedTerms('გამოიყენე „{reset}“. {operation, select, revert {გაუქმება} other {x}}'),
    ).toEqual([]);
  });

  it('are translated in every story, lesson and level', () => {
    const all = [...stories, ...lessons, ...levels].flatMap((stop) =>
      strings(stop.translations.ka, stop.id),
    );
    const bad = all.filter(([, text]) => untranslatedTerms(text).length > 0);
    expect(bad).toEqual([]);
  });
});
