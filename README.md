# emberline-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/yohanlie2/emberline-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/yohanlie2/emberline-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Emberline Curling — four ends under the aurora.** You skip Ember against
Sigrun of Glacier on a sheet seen from above: hack, hog lines, free guard
zone and a big painted house. It runs in a desktop browser from static
files, with no network requests and no build step.

## How it plays

- **Mouse** aims the skip's broom; the dotted line shows the curl bending home
- **A / D** sets the handle: in-turn curls up, out-turn curls down, **S** no turn
- **Hold SPACE** (or mouse) for weight, release to deliver. The meter reads
  guard, draw, hack, control and takeout weight
- **Hold SPACE while it slides** to sweep: brushes warm the pebble, the stone
  runs farther and holds its line, and the brush trail stays on the ice
- Real curling rules: eight stones a side, four ends, hammer to the team
  scored upon, blank ends keep the hammer, hogged stones come off, the
  free guard zone protects early guards, and only the closest team's
  stones count. Tied after four ends? An extra end decides it
- Sigrun reads the house like a skip: centre guards, draws to the button,
  freezes onto buried counters, and takeouts with the hammer late
- Sound is synthesised with WebAudio: granite rumble, brush swish, stone
  clack and the scoring chime. **P** mutes, **R** restarts

## Run it

Open `game/index.html` in a desktop browser, or serve it:

```
node serve.ts   # http://localhost:8080
```

Screenshot scenes: `?shot=cover`, `?shot=aim`, `?shot=takeout`, `?shot=score`.
Logic tests: `node tests/run-tests.mjs` (scoring, curl, sweeping, takeouts,
guard weight and the Glacier skip's calls).

## Source layout

- `game/src/config.js` — sheet geometry, teams, match rules, ice constants
- `game/src/physics.js` — sliding, late curl, sweeping, collisions, scoring
- `game/src/ai.js` — Sigrun's shot selection and the broadcast read of the end
- `game/src/render.js` — the sheet, house, stones, sweepers, scorebug, panels
- `game/src/audio.js` — synthesised rink sound, no audio files
- `game/src/main.js` — match flow, input, callouts, screenshot scenes
- `main.ts` — hand-in program: copies `game/` and `screenshots/` out and
  writes `dossier.json` with the vendored make.fun library

MIT licensed.
