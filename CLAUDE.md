# HEADstart: notes for Claude

A playful browser game that teaches Git to complete beginners (students of 10x college, aged 17+).
Full feature plan: https://claude.ai/artifact/Pb2qTx3ExUGFykARUFS9oS

## Owner's decisions

- Next.js 16 App Router + React 19 + TypeScript strict (TypeScript pinned to 6.0).
- Own simulated Git engine (`packages/engine`) and own terminal (`packages/terminal`). No
  isomorphic-git, no xterm.js. The engine must not depend on React or Next.js.
- 3D view with Three.js through React Three Fiber 9 (WebGL, not v10/WebGPU), with an automatic 2D
  fallback for reduced motion, weak devices or no WebGL. Terminal and UI stay 2D.
- Must work on phone, tablet and desktop. English only for now.
- Style: the 10x design system (black ground, white text, brand-red `#ce2a4c` for actions,
  2px/4px radius, hard white offset shadows, no emoji). Tokens live in `apps/web/app/globals.css`.
  The real 10x Georgian fonts are licensed and must not be committed; Space Grotesk and Tektur
  stand in.
- Bun for packages and scripts, Biome for linting and formatting. Tests use Vitest.
- MIT licence. No deployment yet (no Vercel, no Supabase until the first version is ready).
- Work locally; push to GitHub (Makhare10x/headstart) only when the owner says so.

## Commands

```bash
bun install
bun run dev        # http://localhost:3000
bun run test       # Vitest in every package
bun run typecheck
bun run check      # Biome; check:fix to fix
bun run build
```

## Engine rules

- `execute(state, line)` never mutates `state`; it returns `{ state, output, events, exitCode }`.
- Output matches real Git wording; add a `tip` line for beginners when a message is hard.
- Every visible change emits an event so the visualizer can animate it.
- Every new command or flag needs tests. Level files are validated and their `solution` is played
  in tests.

## Roadmap (MVP = worlds 0 to 3)

Done: engine core (init, status, add, commit, log, shell helpers), terminal component, 3D/2D
visualizer, game screen, levels 1.1 to 1.3. Next: diff and restore, branch/switch/checkout,
merge (fast-forward, 3-way, conflicts), the rest of worlds 1 to 3, World 0 intro, stars and
progress saved locally.
