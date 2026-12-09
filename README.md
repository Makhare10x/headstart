# HEADstart

**Learn Git by playing.** HEADstart is a playful browser game for complete beginners: you type real
Git commands into a terminal, watch your repository change, and level up from your first commit to
rescuing a broken project. It is made for the students of 10x college and is free and open source.

> Status: early development. The Git engine core works and is tested; the 3D visualizer and the
> levels come next.

## Try it locally

You need Node.js 22 or newer and pnpm 10 (`corepack enable` sets pnpm up).

```bash
pnpm install
pnpm dev          # http://localhost:3000, then open /play
pnpm test         # all unit tests
```

## How it is built

| Folder              | What it is                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `apps/web`          | The Next.js 16 app (React 19, Tailwind CSS 4, 10x design tokens)                                             |
| `packages/engine`   | A simulated Git engine in plain TypeScript. Every command returns the new state, output and animation events |
| `packages/terminal` | Terminal logic: command history and Tab completion (the React terminal component comes next)                 |
| `packages/levels`   | Level files in JSON, the Zod schema that checks them, and the goal checker                                   |

The engine and terminal do not depend on Next.js or React, so they are easy to test and reuse.

### The engine in one example

```ts
import { createRepoState, execute } from '@headstart/engine';

let state = createRepoState({ files: { 'recipe.txt': 'Khachapuri\n' } });
for (const line of ['git init', 'git add recipe.txt', 'git commit -m "Add recipe"']) {
  const result = execute(state, line);
  console.log(result.output); // what the terminal prints, like real Git
  console.log(result.events); // what the visualizer animates
  state = result.state; // a new state; the old one is never changed
}
```

Supported today: `git init`, `status`, `add`, `commit` (`-m`, `-a`, `--amend`, `--allow-empty`),
`log` (`--oneline`, `--graph`, `--all`, `-n`), and the shell helpers `ls`, `cat`, `echo > file`,
`touch`, `rm`, `pwd`, `clear`, `help`. Blob ids match real Git's `git hash-object`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). New levels are welcome as pull requests.

## Licence

[MIT](LICENSE). The 10x name and logo belong to 10x college and are not covered by the MIT licence.
