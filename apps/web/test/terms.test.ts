import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { untranslatedTerms } from '@headstart/levels';
import { describe, expect, it } from 'vitest';
import { commandDocs, concepts } from '../docs';
import { glossary } from '../docs/glossary';
import ka from '../messages/ka.json';

/** Every string in a value. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

const bad = (texts: string[]) => texts.filter((t) => untranslatedTerms(t).length > 0);

describe('Georgian Git terms', () => {
  it('are translated in the interface messages', () => {
    expect(bad(strings(ka))).toEqual([]);
  });

  it('are translated in the docs and the glossary', () => {
    expect(bad(concepts.flatMap((c) => strings(c.text.ka)))).toEqual([]);
    expect(
      bad(
        commandDocs.flatMap((c) => [
          ...strings(c.text.ka),
          ...c.forms.map((f) => f.text.ka),
          ...c.options.map((o) => o.text.ka),
        ]),
      ),
    ).toEqual([]);
    expect(bad(glossary.flatMap((g) => [g.term.ka, g.meaning.ka]))).toEqual([]);
  });

  it('are translated in the engine tips', () => {
    const root = join(__dirname, '../../../packages/engine/src');
    const files = [
      ...readdirSync(root).map((f) => join(root, f)),
      ...readdirSync(join(root, 'commands')).map((f) => join(root, 'commands', f)),
    ].filter((f) => f.endsWith('.ts'));
    const tips = files.flatMap((f) =>
      [...readFileSync(f, 'utf8').matchAll(/ka: ['`](.*)['`],?$/gm)].map((m) => m[1]!),
    );
    expect(tips.length).toBeGreaterThan(50);
    expect(bad(tips)).toEqual([]);
  });
});
