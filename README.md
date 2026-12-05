[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/daytonruell/deep-drift-star-chart-expedition-v2/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/daytonruell/deep-drift-star-chart-expedition-v2/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Deep Drift — Star Chart Expedition

A complete, original space exploration game for the desktop browser, built
for make.fun's "best space exploration game" bounty
(`best-space-exploration-game-20261204-1200`).

Pilot a survey ship across three sectors of an uncharted star chart:

- **Fly** with WASD / arrow keys — Newtonian thrust and drift, fuel burns
  while you thrust, so every route is a decision.
- **Scan** planets by holding **E** beside them; a progress ring fills and
  the discovery lands in the log with credits.
- **Recover** gold data cores for credits and fuel.
- **Dodge** drifting asteroids — strikes scar the hull.
- **Refit** between sectors: pick 1 of 3 upgrades (tank, plating, scanner,
  scoop, thrusters, deflector, survey nav, recycler).
- **Win** by charting the Hollow Deep and reaching the Home Beacon;
  **lose** adrift without fuel, or with a breached hull.

The HUD shows fuel, hull, credits and data cores at all times, beside a
minimap of the whole sector and a running discovery log. Mouse clicks drop
a navigation waypoint; refit choices also answer to keys 1–3.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Static files only, no network requests: `game/index.html` plus the ES
modules under `game/src/` (`config`, `random`, `world`, `ship`, `input`,
`render`, `hud`, `main` — one job each). `?seed=N` fixes the chart;
`?shot=title|explore|scan|refit` stages the dossier screenshots.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored `vendor/makefun-game.ts`.
