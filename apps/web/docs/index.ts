import type { Locale } from '@/i18n/config';
import { commandDocs } from './commands';
import { branches } from './concepts/branches';
import { cherryPick } from './concepts/cherry-pick';
import { commits } from './concepts/commits';
import { diff } from './concepts/diff';
import { head } from './concepts/head';
import { history } from './concepts/history';
import { merging } from './concepts/merging';
import { rebase } from './concepts/rebase';
import { repository } from './concepts/repository';
import { reset } from './concepts/reset';
import { revert } from './concepts/revert';
import { staging } from './concepts/staging';
import { stash } from './concepts/stash';
import { switching } from './concepts/switching';
import { terminal } from './concepts/terminal';
import { threeAreas } from './concepts/three-areas';
import { undo } from './concepts/undo';
import type { CommandDoc, Concept } from './types';

export type * from './types';

/** Every concept page, in reading order. */
export const concepts: Concept[] = [
  terminal,
  repository,
  threeAreas,
  staging,
  commits,
  history,
  diff,
  undo,
  branches,
  switching,
  head,
  merging,
  reset,
  revert,
  rebase,
  cherryPick,
  stash,
];

export const findConcept = (slug: string): Concept | undefined =>
  concepts.find((c) => c.slug === slug);

/** The concepts a level practises, with their titles, for the "learn more" links. */
export function conceptsForLevel(levelId: string, locale: Locale) {
  return concepts
    .filter((c) => c.levels.includes(levelId))
    .map((c) => ({ slug: c.slug, title: c.text[locale].title }));
}

export { commandDocs } from './commands';

export const findCommand = (slug: string): CommandDoc | undefined =>
  commandDocs.find((c) => c.slug === slug);

/** Command pages that point to this concept. */
export const commandsForConcept = (slug: string): CommandDoc[] =>
  commandDocs.filter((c) => c.concepts.includes(slug));

/** Whether a docs link target (a concept slug, or a path like `/commands/git-add`) has a page. */
export function linkExists(target: string): boolean {
  if (!target.startsWith('/')) return findConcept(target) !== undefined;
  const [section, slug, ...rest] = target.slice(1).split('/');
  if (rest.length > 0) return false;
  if (section === 'commands') return slug === undefined || findCommand(slug) !== undefined;
  if (section === 'docs') return slug === undefined || findConcept(slug) !== undefined;
  return false;
}

/** The page before and after this one, in reading order. */
export function neighbours(slug: string): { prev?: Concept; next?: Concept } {
  const i = concepts.findIndex((c) => c.slug === slug);
  return { prev: concepts[i - 1], next: i < 0 ? undefined : concepts[i + 1] };
}
