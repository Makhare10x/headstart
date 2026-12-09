# HEADstart

**Learn Git by playing.** HEADstart is a playful browser game for complete beginners: you type real
Git commands into a terminal, watch your repository change, and level up from your first commit to
rescuing a broken project. It is made for the students of 10x college and is free and open source.
The game speaks Georgian and English; Git's own output stays in English, as in a real terminal.

> Status: early development. The Git engine, terminal, animated commit graph, file tree, sandbox
> and the first levels work, in Georgian and English; more commands and levels come next.

## Try it locally

You need [Bun](https://bun.sh) 1.3 or newer and Node.js 22 or newer (Next.js runs on Node).

```bash
bun install
bun run dev        # http://localhost:3000 (opens /ka or /en)
bun run test       # all unit tests
bun run check      # Biome: lint and formatting
bun run check:fix  # Biome: fix what it can
```

## How it is built

| Folder              | What it is                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `apps/web`          | The Next.js 16 app (React 19, Tailwind CSS 4, 10x design tokens, animated SVG graph with Motion, ka/en)      |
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

Supported today: `git init`, `status` (`-s`), `add`, `commit` (`-m`, `-a`, `--amend`,
`--allow-empty`), `log` (`--oneline`, `--graph` with branch lines, `--all`, `-n`), `diff`
(`--staged`, `HEAD`, two commits, paths), `restore` (`--staged`, `--worktree`, `--source`),
`branch` (list, create, `-d`, `-D`), `switch` (`-c`, `--detach`, `-`), `checkout` (branches,
commits for a detached HEAD, `-b`), revisions like `HEAD~2` and `main^`, and the shell helpers
`ls`, `cat`,
`echo > file`, `echo >> file`, `touch`, `rm`, `pwd`, `clear`, `help`. Output is coloured like real
Git, and blob ids match real Git's `git hash-object`.

`execute(state, line, { locale: 'ka' })` writes HEADstart's beginner tips in Georgian.

### What you see

- **Commit graph:** commits, branch lines, branch labels and HEAD, drawn in SVG and animated with
  [Motion](https://motion.dev). New commits pop in, new branches drop in with their own colour,
  and HEAD slides when you switch.
- **Files:** the working directory as a folder tree with status badges, and the staging area. In
  the sandbox, buttons create, change and delete files by typing the matching shell command, so
  there is always something new to commit.
- **Terminal:** history, Tab completion (also for branch names) and tappable command chips for
  phones.

### Languages

Pages live under `/ka` and `/en`. A bare address like `/play` opens in the language you picked
last time, or your browser's language, or Georgian. Interface text is in
`apps/web/i18n/dictionaries/`, level texts in each level's `translations.ka`, and engine tips are
written in both languages.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). New levels are welcome as pull requests.

## Licence

[MIT](LICENSE). The 10x name and logo belong to 10x college and are not covered by the MIT licence.
