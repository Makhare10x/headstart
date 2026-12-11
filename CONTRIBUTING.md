# Contributing to HEADstart

Thanks for helping! Students and teachers are especially welcome.

## Setup

Install [Bun](https://bun.sh) and Node.js 22, then:

```bash
bun install
bun run test
```

Before opening a pull request, run `bun run check:fix`, `bun run typecheck` and `bun run test`.
CI runs the same checks. Biome handles both linting and formatting; its editor plugins format on save.

## Adding a level

1. Copy a file in `packages/levels/levels/` and give it the next id, like `3.1-fast-forward.json`.
2. Fill in the goal, Hedi's story lines, the start files, the goals, three hints (a nudge, the
   concept, the exact command), the par and a `solution`.
   Add the same texts in Georgian under `translations.ka` (title, goal, story, goal labels in the
   same order, and the three hints).
3. Import it in `packages/levels/src/index.ts`.
4. Run `bun run test`. The tests check the file against the schema and play your solution to prove the
   level can be solved.

World 0 stops (`0.x-*.json`) are stories with no typing: Hedi's lines (`steps`), the scene they
play in (`copies`, `snapshots` or `travel`), and an optional one-question check per step. Import
them into `stories` in `packages/levels/src/index.ts`; the tests check each one can be played to
the end and has a full Georgian translation.

## Engine rules

- `execute(state, line)` never changes `state`; it returns a new one.
- Output should match real Git's wording, so learners recognise it later. Add a friendly `tip`
  line when a message is hard for beginners.
- Every visible change emits an event, so the visualizer can animate it.
- Tips are written in English and Georgian (`{ en, ka }`); Git's own output stays English.
- Every new command or flag needs tests.
