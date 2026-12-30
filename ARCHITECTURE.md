# Architecture

## Overview

```
input -> Command -> SimRunner -> step() -> SimState -> Phaser scene
        (render)              (sim)                    (render)
```

| Path          | Role                             | May import                 |
| ------------- | -------------------------------- | -------------------------- |
| `src/sim`     | Game rules and state             | Only itself                |
| `src/render`  | Phaser scenes: drawing and input | Phaser, `src/sim/index.ts` |
| `src/main.ts` | Starts the game                  | `src/render`               |
| `tests/sim`   | Tests, run in Node               | `src/sim`                  |

Keeping the simulation separate lets it run without a browser for balance testing, and makes replays and PvP possible later.

## Simulation

`step(state, commands)` advances the match by one tick. There are 20 ticks per second (`TICK_RATE`), whatever the frame rate.

`SimState` is plain JSON data and includes the tick number and the RNG state, so a saved match continues exactly where it left off.

`SimRunner` connects real time to ticks. Each frame, the scene passes in the elapsed time, and the runner executes every tick now due. It also stamps each command with the tick it applies to and logs it. **The seed and the command log reproduce the whole match.**

### Determinism

The same seed and commands must give the same state in every browser. Two checks protect this:

- `src/sim/tsconfig.json` leaves out browser types, so using `document` fails to compile.
- ESLint rejects outside imports, `Math.random`, clocks, timers and `Math` functions that engines may round differently.

They cannot catch everything. Array sorts with inconsistent comparators, and state kept in module variables, still need care.

## Rendering

Scenes read the state through a read-only type and draw it. The simulation moves in 50 ms jumps, so a scene remembers the previous and current positions and blends them using `SimRunner.alpha`. This draws the game up to one tick behind the simulation.

The world is 1280x720 game pixels, scaled to fit the screen. Landscape is an assumption; `DESIGN.md` still lists orientation as an open question.

## Tradeoffs

| Choice                              | Benefit                                | Cost                                                                                             |
| ----------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 20 ticks per second                 | Cheap to simulate in bulk              | Rendering must interpolate                                                                       |
| `step` changes the state in place   | Fast, little garbage                   | Callers must copy anything they want to keep                                                     |
| At most 250 ms simulated per frame  | No freeze or sudden jump after a pause | Hidden tabs pause the match, and very slow devices run it slowly. PvP will need another approach |
| Phaser's frame `delta` as the clock | Smooth, already available              | Phaser smooths and caps it, so match time can drift slightly from real time                      |
| Phaser's `AUTO` renderer            | Still runs without WebGL               | Phaser 4 deprecates Canvas, so avoid WebGL-only features or guard them                           |
| Rendering has no automated tests    | No fake DOM or browser in CI           | Check visual changes by running the game                                                         |
| TypeScript 6.0, not 7               | Type-aware linting works               | Slower compiler until `typescript-eslint` supports 7                                             |

## Build and deployment

`.github/workflows/ci.yml` runs formatting, lint, tests and the build on every pull request and on every push to `main`. If they pass on `main`, the same build is deployed to GitHub Pages at <https://badfrienderic.github.io/ancient-war/>.

The path `/ancient-war/` is set as `base` in `vite.config.ts` and must match the repository name.
