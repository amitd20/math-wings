# Math Wings (כנפי חשבון)

A kid-friendly flying math game. Instead of pipes, the avatar flies through answer lanes; the
child picks the lane with the right answer to the equation shown at the top.

React + Vite + TypeScript, HTML5 Canvas game loop, localStorage, installable offline PWA.
Hebrew (RTL) by default, English included.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

Add `?debug=1` to the URL (e.g. `http://localhost:5173/?debug=1#/`) to see the hitbox, lane
boundaries, the live % of the hitbox in each lane, FPS, stage and speed. In debug mode the engine is
also exposed as `window.__mwEngine`.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository (branch `main`).
2. In the repo: **Settings → Pages → Source: GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` tests, builds and publishes `dist/` on every push.

The build uses a relative base (`./`) and hash routing, so it works under any sub-path. To force a
specific base, build with `BASE_PATH=/your-repo/ npm run build`.

## Project layout

```
src/
  config/        modes.ts (modes, multipliers, min reading time), progression.ts, physics.ts
  math/          equation + distractor generators, seedable RNG
  game/          sim.ts (pure simulation), lanes.ts (60% rule), renderer.ts (canvas), engine.ts (loop)
  data/          schema, migrations, repository (localStorage), store, selectors (ranks/stats)
  achievements/  definitions (data-driven) + evaluator
  avatars/       original SVG avatars with a face slot
  audio/         Web Audio sound effects + music
  i18n/          all strings (he / en)
  components/    shared UI
  screens/       main, user, ranks, modes, game, results, settings, howto
```

## Tuning difficulty

| What | Where |
|---|---|
| Points per correct answer | `MODES[*].multiplier` in `src/config/modes.ts` |
| Minimum reading time per mode (caps speed) | `MODES[*].minReadTimeMs` |
| Starting reading time (≈ start speed) | `BASE_READ_MS` in `src/config/progression.ts` |
| Feedback time between gates | `FEEDBACK_MS` |
| Speed-ups | `STAGE1_SPEEDUP`, `LATER_STAGE_SPEEDUP`, `CORRECT_PER_STAGE` |
| When 3 lanes start | `THREE_LANES_AFTER` |
| Gravity / flap / fall speed | `GRAVITY`, `FLAP_VELOCITY`, `MAX_FALL_SPEED` in `src/config/physics.ts` |
| Hitbox size, 60% threshold | `HITBOX_H`, `LANE_THRESHOLD` |
| Lives, respawn invulnerability | `LIVES`, `RESPAWN_INVULN_MS` |

Gate spacing is derived: time between gates = `FEEDBACK_MS` + reading time, and the reading time is
also the time a gate takes from the right edge to the avatar. So the speed is the same on every
screen size, and the equation is always readable in time. Tests check that the avatar can get from
the top lane to the bottom lane within the fastest reading time, so re-run `npm test` after changing
physics.

## Data

Everything is stored in `localStorage` under `mathwings:data` (schema version 2). To change the
schema, bump `SCHEMA_VERSION` in `src/data/schema.ts` and add a migration in
`src/data/migrations.ts`. Damaged data is backed up to `mathwings:corrupt-backup` and the app starts
fresh. Face photos are cropped to 160×160 JPEG and never leave the device.
