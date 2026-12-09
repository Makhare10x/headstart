import { SUPPORTED_GIT_COMMANDS, SUPPORTED_SHELL_COMMANDS } from '@headstart/engine';
import { levels } from '@headstart/levels';
import { describe, expect, it } from 'vitest';
import {
  commandDocs,
  concepts,
  conceptsForLevel,
  findCommand,
  findConcept,
  linkExists,
  neighbours,
} from '../docs';
import { glossary } from '../docs/glossary';
import type { Concept, DocBlock, DocExample } from '../docs/types';
import { LOCALES } from '../i18n/config';
import { runExample } from '../lib/doc-example';
import { parseInline, plainText } from '../lib/inline';

/** Every piece of text in a block, for the language checks. */
function texts(block: DocBlock): string[] {
  switch (block.type) {
    case 'list':
      return block.items;
    case 'table':
      return [...block.head, ...block.rows.flat()];
    case 'example':
      return [block.caption];
    default:
      return [block.text];
  }
}

/** The shape of a block without its words, so both languages can be compared. */
function shape(block: DocBlock): unknown {
  switch (block.type) {
    case 'list':
      return [block.type, block.items.length, block.ordered ?? false];
    case 'table':
      return [block.type, block.head.length, block.rows.map((r) => r.length)];
    case 'example':
      return [block.type, block.example];
    case 'note':
      return [block.type, block.tone];
    default:
      return [block.type];
  }
}

const allText = (c: Concept, locale: 'en' | 'ka') => {
  const t = c.text[locale];
  return [t.title, t.summary, ...t.body.flatMap(texts)];
};

describe('concept docs', () => {
  it('has unique slugs and valid links', () => {
    const slugs = concepts.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const levelIds = new Set(levels.map((l) => l.id));
    for (const c of concepts) {
      for (const slug of c.related) expect(findConcept(slug), `${c.slug} -> ${slug}`).toBeDefined();
      for (const id of c.levels) expect(levelIds.has(id), `${c.slug} level ${id}`).toBe(true);
      for (const locale of LOCALES) {
        for (const text of allText(c, locale)) {
          for (const part of parseInline(text)) {
            if (part.kind === 'link')
              expect(linkExists(part.target), `${c.slug}: ${part.target}`).toBe(true);
          }
        }
      }
    }
  });

  it('every level links to at least one concept', () => {
    for (const level of levels) {
      expect(conceptsForLevel(level.id, 'en').length, level.id).toBeGreaterThan(0);
    }
  });

  it('Georgian has the same blocks as English, in the same order', () => {
    for (const c of concepts) {
      expect(c.text.ka.body.map(shape), c.slug).toEqual(c.text.en.body.map(shape));
    }
  });

  it('Georgian uses Georgian quotes and no long dashes', () => {
    for (const c of concepts) {
      for (const text of allText(c, 'ka')) {
        expect(text, c.slug).not.toMatch(/—/);
        expect(text, c.slug).not.toMatch(/"[^"]*[ა-ჿ][^"]*"/);
      }
    }
  });

  it('every example is used, and every used example exists', () => {
    for (const c of concepts) {
      const used = c.text.en.body.flatMap((b) => (b.type === 'example' ? [b.example] : []));
      expect(new Set(used), c.slug).toEqual(new Set(Object.keys(c.examples)));
    }
  });

  it('every example runs: commands succeed unless they are meant to fail', () => {
    for (const c of concepts) expectExamplesRun(c.slug, c.examples);
  });

  it('checks link targets', () => {
    expect(linkExists('staging')).toBe(true);
    expect(linkExists('nope')).toBe(false);
    expect(linkExists('/commands')).toBe(true);
    expect(linkExists('/commands/git-add')).toBe(true);
    expect(linkExists('/commands/git-nope')).toBe(false);
    expect(linkExists('/docs/head')).toBe(true);
    expect(linkExists('/levels')).toBe(false);
  });

  it('finds neighbours in reading order', () => {
    expect(neighbours(concepts[0]!.slug).prev).toBeUndefined();
    expect(neighbours(concepts[0]!.slug).next).toBe(concepts[1]);
    expect(neighbours(concepts.at(-1)!.slug).next).toBeUndefined();
  });
});

/** Runs every example in both languages and checks each command's exit code. */
function expectExamplesRun(owner: string, examples: Record<string, DocExample>) {
  for (const [name, example] of Object.entries(examples)) {
    for (const locale of LOCALES) {
      const run = runExample(example, locale);
      expect(run.setupErrors, `${owner}/${name} setup`).toEqual([]);
      for (const step of run.steps) {
        expect(step.exitCode !== 0, `${owner}/${name}: ${step.command}`).toBe(step.expectFailure);
      }
    }
  }
}

describe('glossary', () => {
  it('links every term to a concept, in both languages', () => {
    const seen = new Set<string>();
    for (const entry of glossary) {
      expect(seen.has(entry.term.en), entry.term.en).toBe(false);
      seen.add(entry.term.en);
      expect(findConcept(entry.concept), entry.term.en).toBeDefined();
      expect(entry.term.ka.trim(), entry.term.en).not.toBe('');
      expect(entry.meaning.ka, entry.term.en).not.toMatch(/"[^"]*[ა-ჿ][^"]*"|—/);
    }
  });
});

describe('command reference', () => {
  it('has a page for every command the terminal understands, and no others', () => {
    const supported = [
      'git',
      ...SUPPORTED_GIT_COMMANDS.map((c) => `git ${c}`),
      ...SUPPORTED_SHELL_COMMANDS,
    ].sort();
    expect(commandDocs.map((c) => c.name).sort()).toEqual(supported);
  });

  it('has unique slugs and links to real concepts', () => {
    const slugs = commandDocs.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const c of commandDocs) {
      expect(findCommand(c.slug)).toBe(c);
      for (const slug of c.concepts)
        expect(findConcept(slug), `${c.slug} -> ${slug}`).toBeDefined();
      for (const locale of LOCALES) {
        for (const block of c.text[locale].body) {
          for (const text of texts(block)) {
            for (const part of parseInline(text)) {
              if (part.kind === 'link') expect(linkExists(part.target), c.slug).toBe(true);
            }
          }
        }
      }
    }
  });

  it('Georgian has the same blocks, and every text in both languages', () => {
    for (const c of commandDocs) {
      expect(c.text.ka.body.map(shape), c.slug).toEqual(c.text.en.body.map(shape));
      const ka = [
        c.text.ka.summary,
        ...c.text.ka.body.flatMap(texts),
        ...c.forms.map((f) => f.text.ka),
        ...c.options.map((o) => o.text.ka),
      ];
      for (const text of ka) {
        expect(text, c.slug).toMatch(/\S/);
        expect(text, c.slug).not.toMatch(/—/);
        expect(text, c.slug).not.toMatch(/"[^"]*[ა-ჿ][^"]*"/);
      }
    }
  });

  it('every example is used and runs', () => {
    for (const c of commandDocs) {
      const used = c.text.en.body.flatMap((b) => (b.type === 'example' ? [b.example] : []));
      expect(new Set(used), c.slug).toEqual(new Set(Object.keys(c.examples)));
      expectExamplesRun(c.slug, c.examples);
    }
  });
});

describe('parseInline', () => {
  it('splits code, bold and links', () => {
    expect(parseInline('Run `git add` on **one** [file](staging).')).toEqual([
      { kind: 'text', text: 'Run ' },
      { kind: 'code', text: 'git add' },
      { kind: 'text', text: ' on ' },
      { kind: 'bold', text: 'one' },
      { kind: 'text', text: ' ' },
      { kind: 'link', text: 'file', target: 'staging' },
      { kind: 'text', text: '.' },
    ]);
  });

  it('leaves unmatched markup as text', () => {
    expect(plainText('a `b and **c')).toBe('a `b and **c');
    expect(plainText('`x` y')).toBe('x y');
  });
});
