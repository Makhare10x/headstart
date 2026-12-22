import { tokenize } from '@headstart/engine';
import { describe, expect, it } from 'vitest';
import { lessons, levels, stopIds, stopKind } from '../src/index';

/**
 * The forms of a command that a learner has to know: `ls`, `echo >`, `git commit`,
 * `git commit -m`, `git reset --hard`. Arguments like file names and messages do not count.
 */
function forms(line: string): string[] {
  const parsed = tokenize(line);
  if (!parsed.ok) return [line];
  const words = parsed.tokens.map((t) => (t.quoted ? '"…"' : t.value));
  const [command, sub, ...rest] = words;
  if (command === 'echo') {
    return [words.includes('>>') ? 'echo >>' : words.includes('>') ? 'echo >' : 'echo'];
  }
  if (command !== 'git') return [command ?? ''];
  const base = `git ${sub}`;
  const flags = rest.filter((w) => w.startsWith('-')).map((f) => `${base} ${f.split('=')[0]}`);
  return [base, ...flags];
}

describe('levels only need commands the learner has met', () => {
  it('every command in a solution was run in an earlier lesson or used in an earlier level', () => {
    const met = new Set<string>();
    const missing: string[] = [];
    for (const id of stopIds) {
      const kind = stopKind(id);
      if (kind === 'lesson') {
        for (const step of lessons.find((l) => l.id === id)!.steps) {
          if (step.run) for (const form of forms(step.run)) met.add(form);
        }
      } else if (kind === 'level') {
        const used = levels.find((l) => l.id === id)!.solution.flatMap(forms);
        for (const form of new Set(used)) if (!met.has(form)) missing.push(`${id}: ${form}`);
        for (const form of used) met.add(form);
      }
    }
    expect(missing).toEqual([]);
  });

  it('says how to write files in the level itself, without needing a hint', () => {
    for (const level of levels) {
      const writes = level.solution
        .map((line) => line.split(' ')[0]!)
        .filter((command) => command === 'echo' || command === 'touch');
      for (const command of new Set(writes)) {
        for (const text of [level, level.translations.ka!]) {
          const shown = `${text.goal} ${text.story.intro}`;
          expect(shown, `${level.id} should explain ${command}`).toContain(command);
        }
      }
    }
  });

  it('reads the command forms', () => {
    expect(forms('echo "hi" > a.txt')).toEqual(['echo >']);
    expect(forms('git commit -am "Fix"')).toEqual(['git commit', 'git commit -am']);
    expect(forms('git restore --source=HEAD~1 a.txt')).toEqual([
      'git restore',
      'git restore --source',
    ]);
  });
});
