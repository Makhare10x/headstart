# HEADstart

**Learn Git by playing.** HEADstart is a playful browser game for complete beginners: you type real
Git commands into a terminal, watch your repository change, and level up from your first commit to
rescuing a broken project. It is made for the students of 10x college and is free and open source.

> Status: early development. The Git engine, terminal, 3D view and the first levels work; more
> commands and levels come next.

## Try it locally

You need [Bun](https://bun.sh) 1.3 or newer and Node.js 22 or newer (Next.js runs on Node).

```bash
bun install
bun run dev        # http://localhost:3000
bun run test       # all unit tests
bun run check      # Biome: lint and formatting
bun run check:fix  # Biome: fix what it can
```

## How it is built

| Folder              | What it is                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `apps/web`          | The Next.js 16 app (React 19, Tailwind CSS 4, 10x design tokens, 3D view with React Three Fiber)             |
| `packages/engine`   | A simulated Git engine in plain TypeScript. Every command returns the new state, output and animation events |
| `packages/terminal` | The `<Terminal>` React component, command history and Tab completion                                         |
| `packages/levels`   | Level files in JSON, the Zod schema that checks them, and the goal checker                                   |

The engine does not depend on Next.js or React, and the terminal only on React, so they are easy to
test and reuse. Bun manages the workspace and Biome lints and formats the code.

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
