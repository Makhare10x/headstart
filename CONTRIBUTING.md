# Contributing to HEADstart

Thanks for helping! Students and teachers are especially welcome.

## Setup

```bash
corepack enable
pnpm install
pnpm test
```

Before opening a pull request, run `pnpm format`, `pnpm typecheck`, `pnpm lint` and `pnpm test`.
CI runs the same checks.

## Adding a level

1. Copy a file in `packages/levels/levels/` and give it the next id, like `1.4-read-the-history.json`.
2. Fill in the goal, Hedi's story lines, the start files, the goals, three hints (a nudge, the
   concept, the exact command), the par and a `solution`.
3. Import it in `packages/levels/src/index.ts`.
4. Run `pnpm test`. The tests check the file against the schema and play your solution to prove the
   level can be solved.

## Engine rules

- `execute(state, line)` never changes `state`; it returns a new one.
- Output should match real Git's wording, so learners recognise it later. Add a friendly `tip`
  line when a message is hard for beginners.
- Every visible change emits an event, so the visualizer can animate it.
- Every new command or flag needs tests.
