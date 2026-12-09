import type { Locale } from '@/i18n/config';

/**
 * Concept docs: one page per Git idea the game teaches. Text uses a tiny inline markup
 * (see `lib/inline.ts`): `code`, **bold** and [links](slug) to other concepts.
 */

/** A command in an example. `fails` marks a command that is meant to show an error. */
export type ExampleCommand = string | { cmd: string; fails: true };

/** A terminal session, run through the real engine when the page is built. */
export interface DocExample {
  /** Files in the folder before anything runs. */
  files?: Record<string, string>;
  /** Commands run first, out of sight, to build the starting repository. */
  setup?: string[];
  /** Commands shown on the page, each with the output the engine prints. */
  commands: ExampleCommand[];
  /** Draw the commit graph as it stands after the last command. */
  graph?: boolean;
}

export type DocBlock =
  | { type: 'h'; text: string }
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  /** A box: `tip` for a helpful aside, `warn` for a common mistake. */
  | { type: 'note'; tone: 'tip' | 'warn'; text: string }
  | { type: 'table'; head: string[]; rows: string[][] }
  /** Shows `examples[example]`, with a caption above it. */
  | { type: 'example'; example: string; caption: string };

export interface ConceptText {
  title: string;
  /** One or two sentences for the index card and the top of the page. */
  summary: string;
  body: DocBlock[];
}

/** A text in every language HEADstart speaks. */
export type Localized = Record<Locale, string>;

/** One command, for the commands reference: /ka/commands/<slug>. */
export interface CommandDoc {
  /** The address, like `git-add`. */
  slug: string;
  /** As typed, like `git add`. */
  name: string;
  group: 'git' | 'shell';
  /** Ways to call it, each with what that form does. */
  forms: { syntax: string; text: Localized }[];
  /** Every option HEADstart supports. */
  options: { flag: string; text: Localized }[];
  /** Concept pages that explain the idea behind the command. */
  concepts: string[];
  examples: Record<string, DocExample>;
  /** A one-line summary and the page body, with the same blocks in every language. */
  text: Record<Locale, { summary: string; body: DocBlock[] }>;
}

export interface Concept {
  /** The address: /ka/docs/<slug>. */
  slug: string;
  world: number;
  /** Commands this page explains, shown as chips. */
  commands: string[];
  /** Levels that practise this concept. */
  levels: string[];
  /** Slugs of concepts to read next. */
  related: string[];
  examples: Record<string, DocExample>;
  /** The same blocks in every language, in the same order. */
  text: Record<Locale, ConceptText>;
}
