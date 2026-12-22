# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

HEADstart is a playful browser game that teaches Git to complete beginners (students of 10x
college, aged 17+). Full feature plan: https://claude.ai/artifact/Pb2qTx3ExUGFykARUFS9oS

## Owner's decisions

- Next.js 16 App Router + React 19 + TypeScript strict (TypeScript pinned to 6.0). Next 16 differs
  from older versions (middleware is now `proxy.ts`, `PageProps`/`LayoutProps` are global types):
  read the guide in `node_modules/next/dist/docs/` before writing Next.js code (see
  `apps/web/AGENTS.md`).
- Own simulated Git engine (`packages/engine`) and own terminal (`packages/terminal`). No
  isomorphic-git, no xterm.js. The engine must not depend on React or Next.js.
- 2D only (9 Dec 2026): the 3D/Three.js view was removed. The repository picture is an animated
  SVG commit graph plus a working-directory file tree, animated with `motion` (`motion/react`).
  Animations must be smooth (springs) and respect reduced motion (`MotionConfig
  reducedMotion="user"`).
- Must work on phone, tablet and desktop.
- next-intl for interface translations (12 Dec 2026).
- Georgian and English (9 Dec 2026). Georgian is the default. Git's own output and commands stay
  English, as in a real terminal; only HEADstart's own text is translated. Georgian text follows
  the georgian-grammar skill (`.claude/skills/georgian-grammar/SKILL.md`; load it before writing
  any Georgian). Git terms: კომიტი, ბრანჩი, რეპოზიტორი, მოსამზადებელი არე (staging area),
  სამუშაო საქაღალდე. Informal შენ for students.
- Borrowed technical words (22 Dec 2026): write a real Georgian word, with the English word in
  brackets the first time it appears in each text (a level, lesson, story, docs page, interface
  message or tip): ანაბეჭდი (snapshot), ჰეში (hash), თვალყურდაუდევნელი (untracked), წინ გადაწევა
  (fast-forward), გადანახვა (stash), ბაზის შეცვლა (rebase), ამორჩევა (cherry-pick), შესწორება
  (amend), გაუქმება (revert), უკან დაბრუნება (reset), მოწყვეტილი HEAD (detached HEAD), განსხვავება
  (diff). კომიტი, ბრანჩი, რეპოზიტორი and კონფლიქტი stay as they are. Commands (`git stash pop`)
  are never translated.
- Style: a bright, playful take on the 10x design system (9 Dec 2026): warm paper ground
  `#fff7ec`, white cards with 2px ink outlines, hard ink offset shadows, brand-red `#ce2a4c` for
  actions, 10x accents for branches and file states, rounder corners (6/10/16px), no emoji. The
  terminal stays a dark card. Tokens and the `hs-btn`/`hs-card`/`hs-term-*` classes live in
  `apps/web/app/globals.css`. The real 10x Georgian fonts are licensed and must not be committed;
  Space Grotesk and Tektur stand in, and Noto Sans Georgian (OFL) draws Georgian, including
  Mtavruli for uppercase.
- Bun for packages and scripts, Biome for linting and formatting (no Prettier, ESLint or pnpm).
  Tests use Vitest.
- MIT licence. No deployment yet (no Vercel, no Supabase until the first version is ready).
- Work locally; push to GitHub (Makhare10x/headstart) only when the owner says so.

## Commands

```bash
bun install
bun run dev          # http://localhost:3000 (redirects to /ka or /en)
bun run test         # Vitest in every package
bun run typecheck    # tsc in every package; the web app runs `next typegen` first
bun run check        # Biome; `bun run check:fix` to fix. CI runs `bunx biome ci .`
bun run build        # production build of apps/web

# One package, one file or one test
bun --filter @headstart/engine test
cd packages/engine && bunx vitest run test/git-branch.test.ts
cd packages/engine && bunx vitest run -t "switches to an existing branch"
```

CI (`.github/workflows/ci.yml`) runs install with a frozen lockfile, `biome ci`, typecheck, test
and build.

## Architecture

The flow from keypress to animation crosses all four workspaces:

1. `packages/terminal` (`<Terminal>`) collects a line and calls `onSubmit`. It renders output
   lines, using `spans` for colours (`hs-term-green` and so on).
2. `apps/web/lib/game-store.ts` (a zustand store per game screen) calls
   `execute(repo, line, { locale })`, keeps the terminal log, and keeps up to 50 earlier states
   for Undo.
3. `packages/engine`: `execute.ts` tokenizes the line (`tokenize.ts`, a small POSIX-like
   tokenizer with `>`/`>>`) and dispatches to `commands/*`. Each command works on a deep-copied
   state through the `Run` builder in `core.ts` (`out`, `err`, `lines` for coloured spans, `tip`,
   `emit`, `done`/`fail`) and returns `{ state, output, events, exitCode }`.
4. `apps/web/lib/scene.ts` turns `RepoState` into a `SceneModel`: commit columns, lanes per
   branch, stable branch colours, file states, staged count. `describeEvents` turns the last
   events into the caption above the graph.
5. `components/visualizer/CommitGraph.tsx` (SVG + motion) and `components/files/FileTree.tsx`
   draw the scene. React keys are commit hashes, branch names and paths, so motion animates
   changes between states. In the sandbox, the file buttons type real shell commands into the
   terminal (`lib/file-commands.ts`) instead of changing state directly.

Engine facts that span files:

- `RepoState` is plain JSON (worktree, `git` repo or `null` before `git init`, logical `clock`,
  user). The clock advances on each commit, so hashes are deterministic in tests. Blob and commit
  ids follow real Git's format; the tree hash is simplified.
- Real Git commands that aren't supported yet are listed in `PLANNED_GIT_COMMANDS` in
  `execute.ts`, so learners get an honest "not yet". Move a command out of that list when you add
  it.
- An output line's `text` must always equal its `spans` joined, so tests compare plain text.
- A failed command must not leave a half-finished change.

Levels (`packages/levels`): JSON files in `levels/`, imported in `src/index.ts` and validated by
the Zod schema in `src/schema.ts`. `checkGoals` checks the resulting repository, never the commands
typed. A level's optional `mistakes` explain common slips (such as `git add .` staging a file
that had to stay out): Hedi shows one while its goal is broken though it held at the start
(`findMistake`), and a test runs each mistake's `example` to prove it triggers. `localizeLevel` applies `translations.ka`. Tests play every level's `solution` within
`par` and require a complete Georgian translation. Setup, solution and mistake commands must
succeed, except a `git merge` that stops on a conflict (so a level can start mid-merge, like 3.4).

World 0 (`packages/levels/src/story.ts`, files `levels/0.x-*.json`) is stories, not terminal
levels: no typing, Hedi talks the learner through one of a few fixed scenes (`copies`, `snapshots`,
`travel`) drawn by `components/story/StoryScreen.tsx`. Each step has an `action` the scene must
support; the rules live in `apps/web/lib/story.ts` (a button only works on the step that asks for
it; finishing a stop gives three stars). `stopIds` is the whole road (stories, then levels), used
for unlocking and prev/next links; `/[lang]/level/0.x` renders the story screen.

Lessons (`packages/levels/src/lesson.ts`, files `levels/<world>.<letter>-*.json`, like `1.a`) are
watch-and-tap stops before the levels of each new topic: no typing, Hedi explains each step and
the learner taps Run to execute the step's real command (`run`, optionally `fails: true` to show
an error), with quiz questions in between. `before` names the level a lesson leads into; `stopIds`
puts each lesson right before it. The level after a lesson is `guided`: the game shows the next
command of its solution (`apps/web/lib/guide.ts`) and offers it as the first chip. The rules live in
`apps/web/lib/lesson.ts`; `components/lesson/LessonScreen.tsx` uses the real game store, graph,
file tree and a read-only terminal. Every new topic gets a lesson. Tests run every lesson command
and require a full Georgian translation. A stop added later is open when any later stop is done,
so saved progress never shows a lock between finished levels.
A level may only need commands the learner has met: `test/taught.test.ts` fails when a solution
uses a command form (`echo >`, `git reset --hard`, `git switch -c`) that no earlier lesson ran and
no earlier level used. When it fails, add a step to the lesson before, or a new lesson.

Concept docs (`apps/web/docs`, pages at `/[lang]/docs` and `/[lang]/docs/[slug]`): one typed
`Concept` per file in `docs/concepts/`, listed in reading order in `docs/index.ts`. Each holds
`en` and `ka` texts with the same blocks in the same order (`h`, `p`, `list`, `note`, `table`,
`example`); text uses the small inline markup in `lib/inline.ts` (`` `code` ``, `**bold**`,
`[text](concept-slug)`, or `[text](/commands/git-add)` for another page). Examples are commands, not pasted output: `lib/doc-example.ts` runs them
through the engine when the page is built, so the output always matches the game. Mark a command
that is meant to fail as `{ cmd, fails: true }`. `concept.levels` links pages to levels both ways.
`test/docs.test.ts` checks matching block shapes, links, Georgian punctuation, and that every
example runs. Add a page with each new command (merge with World 3).

Commands reference (`apps/web/docs/commands`, pages at `/[lang]/commands` and
`/[lang]/commands/[slug]`): one `CommandDoc` per command the terminal understands (plus `git` itself), with its forms,
every supported option (`{ en, ka }` texts), examples and linked concepts. A test fails unless the
pages match `SUPPORTED_GIT_COMMANDS` and `SUPPORTED_SHELL_COMMANDS` exactly. Both page kinds render
their bodies with `components/docs/DocBlocks.tsx`. `docs/glossary.ts` pairs English and Georgian
Git terms for the docs index.

Internationalization (`apps/web`, next-intl 4):

- Every page lives under `app/[lang]` (only `ka` and `en`; `dynamicParams = false`). Routing is
  in `i18n/routing.ts`; `proxy.ts` is next-intl's middleware and sends bare paths to the
  `hs-lang` cookie, else the browser language, else Georgian.
- Interface text lives in `messages/en.json` and `messages/ka.json` (ICU syntax). `global.d.ts`
  types every key against `en.json`. Plurals are ICU (`{count, plural, one {...} other {...}}`);
  elements inside a sentence are tags filled by `t.rich` (`<cmd></cmd>`).
- Server pages and the layout call `setRequestLocale(lang)` first (keeps pages static), then
  `getTranslations({ locale: lang, namespace })`; client components use `useTranslations` and
  `useLocale`. The language switch uses `Link` from `i18n/navigation.ts`, which sets the cookie.
- `lib/scene.ts` takes translators as arguments (English by default, via `createTranslator`), so
  `.ts` tests can call it without React.
- `test/i18n.test.ts` checks that both languages have the same keys, arguments and tags, that
  every message formats, and Georgian quotes and no long dashes.
- next-intl covers only HEADstart's interface. Engine tips (`{ en, ka }`), level translations
  and docs content keep their own `{ en, ka }` data.

## Rules

- `execute(state, line)` never mutates `state`.
- Output matches real Git wording; add a `tip` when a message is hard for beginners. Tips are
  `{ en, ka }` pairs, so the type forces a Georgian version.
- Every visible change emits an event so the visualizer can animate it.
- Every new command or flag needs tests, and an entry in the commands reference.
- Web tests in `apps/web/test` are `.ts` only (no JSX transform there), so keep testable logic in
  `lib/` or `i18n/`, not in components.

## Roadmap (MVP = worlds 0 to 3, now done; World 4 added)

Done: engine core (init, status, add, commit, log, branch, switch, checkout, shell helpers,
coloured output), diff (worktree, `--staged`, `HEAD`, two commits, paths), restore (`--staged`,
`--worktree`, `--source`), detached HEAD (`checkout <commit>`, `switch --detach`, `switch -`,
revisions like `HEAD~2` and `main^`), `log --graph` with real branch lines, terminal component,
animated 2D graph and file tree, sandbox file actions, game screen, Georgian and English, levels
1.1 to 2.5 (worlds 1 and 2), concept docs for every command so far.
Level map with stars and progress saved locally (`lib/progress.ts`: one star for solving, one
for par, one for no hints; each level opens when the one before is done; work in progress on each
level and in the sandbox is saved in `localStorage` and restored).
Merge (World 3): fast-forward, 3-way merge commits, conflicts (markers, unmerged status,
`diff --cc`, finish with `add` + `commit`), `--abort`, `--continue`, `--no-ff`, `--ff-only`, `-m`;
levels 3.1 to 3.4 and the merging concept page.
World 0 "The Archive": three no-typing story stops (0.1 to 0.3: copies, snapshots, HEAD).
`git rm` (`--cached`, `-r`, `-f`, `-n`, `-q`, `--ignore-unmatch`) and `git mv` (`-f`, `-n`, `-v`,
`-k`, folders), with rename detection in `status`, `diff`, `commit` and `merge`.
Goal preview: the Goal panel draws the graph after the level's solution (`lib/goal-preview.ts`),
commits still to make dashed; hidden for levels that do not change the graph.
World 4 "Time Tower" (levels 4.1 to 4.6): `commit --amend` level, `git reset` (`--soft`, `--mixed`,
`--hard`, paths), `git revert` (`-n`, `-m`, `--continue`, `--skip`, `--abort`), `git cherry-pick`
(several commits, `A..B`, `-x`, `-n`, conflicts), `git rebase` (`<upstream> [<branch>]`, `--onto`,
conflicts, `--continue`, `--skip`, `--abort`; no `-i` yet) and `git stash` (`push`/`save`, `-u`, `-m`,
`list`, `show [-p]`, `pop`, `apply [--index]`, `drop`, `clear`). All checked against real Git 2.54.
The graph shows copies flying in from their original, a dotted arc from a revert to the commit it
undoes, and a stash drawer under the staging area; concept and command pages for each.
Next: World 5 (remotes: clone, fetch, pull, push, tag), playtesting with beginners and polish.

`packages/engine/src/merge3.ts` is a line-based 3-way merge checked against `git merge-file`
(changes on neighbouring lines conflict, as in Git). While a merge waits, `repo.merge` holds
`MERGE_HEAD`, `ORIG_HEAD`, the prepared message and the unmerged paths; the staging area keeps
"our" version of each unmerged path instead of Git's three stages.

Waiting operations: `repo.merge` holds any stop on conflicts, with `kind` (`merge` when absent,
`cherry-pick`, `revert`, `rebase`, `stash`) and an optional `theirs` tree for `diff --cc`; the helpers
in `operation.ts` name the finish and abort commands. `repo.sequence` keeps the commits a
cherry-pick, revert or rebase still has to replay (`commands/git-pick.ts` has the shared `pickStep`).
During a rebase HEAD is detached on the new commits until the last step. `repo.stash` keeps entries
as snapshots plus Git's stash commit id; stash commits are never added to `commits`, so the graph
does not show them. `merge-trees.ts` is the 3-way snapshot merge every one of these uses.

`packages/engine/src/renames.ts` pairs deleted and added paths into renames like Git: identical
content first, then pairs of at least 50% similarity (Git's chunk count). The engine stores no
renames; `status.renamed`, diff headers and the commit summary are derived. Merges are not
rename-aware yet (real Git follows a renamed file through a merge).

`buildHunks` in `packages/engine/src/diff.ts` matches real Git except where a repeated line can
be placed in more than one spot (Git's slider heuristics decide those). `packages/engine/src/graph.ts`
is a port of Git's `graph.c` (two-parent merges) and was checked line by line, colours included,
against real Git on fork, merge and criss-cross histories; keep it that way when changing it.
