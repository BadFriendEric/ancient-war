# Architecture

## Overview

```
input -> Command -> SimRunner -> step() -> SimState -> Phaser scene
        (render)              (sim)                    (render)
```

| Path          | Role                                                     | May import                             |
| ------------- | -------------------------------------------------------- | -------------------------------------- |
| `src/sim`     | Game rules and state                                     | Only itself                            |
| `src/render`  | Phaser scenes: drawing and input                         | Phaser, `src/demo`, `src/sim/index.ts` |
| `src/main.ts` | Starts the game                                          | `src/render`                           |
| `src/demo`    | Random build orders, for the demo and the balance report | `src/sim/index.ts`                     |
| `balance`     | Automated matches and the balance report                 | `src/demo`, `src/sim/index.ts`         |
| `tests/sim`   | Tests, run in Node                                       | Anything except `src/render`           |

Keeping the simulation separate lets it run without a browser for balance testing, and makes replays and PvP possible later.

## Simulation

`step(state, commands)` advances the match by one tick. There are 20 ticks per second (`TICK_RATE`), whatever the frame rate.

`SimState` is plain JSON data and includes the tick number and the RNG state, so a saved match continues exactly where it left off.

Each tick runs these phases in order, treating both players the same:

1. Apply `build` commands.
2. Spawn units from buildings whose timer is up.
3. Fight: every unit picks a target, then all damage lands together, so units can kill each other.
4. March: units with nothing in range move forward.
5. Check whether the match is over. After that, `step` does nothing.

Each unit stores its distance from its own base, so the same code serves both sides. Everyone attacks the closest enemy, which is always the enemy unit furthest along the lane. Ranges are more than twice the top speed, so enemies cannot pass each other in one tick.

Stats and match settings are in `src/sim/data`. `step` and `SimRunner` accept other rules, which the balance report uses for experiments. A replay needs the same rules as the original match.

`SimRunner` connects real time to ticks. Each frame, the scene passes in the elapsed time, and the runner executes every tick now due. It also stamps each command with the tick it applies to and logs it. **The seed, the rules and the command log reproduce the whole match.**

### Determinism

The same seed and commands must give the same state in every browser. Two checks protect this:

- `src/sim/tsconfig.json` leaves out browser types, so using `document` fails to compile.
- ESLint rejects outside imports, `Math.random`, clocks, timers and `Math` functions that engines may round differently.

They cannot catch everything. Array sorts with inconsistent comparators, and state kept in module variables, still need care.

Luck uses a separate random sequence for each player, so one player's hits never change the other's rolls.

## Balance report

`npm run balance` plays automated matches and prints how often counters win, how matches end, and what a head start and luck are worth. It uses fixed seeds, so the same code always prints the same report. Build orders are random and buildings are free, so it measures the combat rules, not how real players would play.

## Rendering

Scenes read the state through a read-only type and draw it. The simulation moves in 50 ms jumps, so a scene remembers the previous and current positions and blends them using `SimRunner.alpha`. This draws the game up to one tick behind the simulation.

The world is 1280x720 game pixels, scaled to fit the screen. The layout is landscape.

## Tradeoffs

| Choice                                        | Benefit                                          | Cost                                                                                             |
| --------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| 20 ticks per second                           | Cheap to simulate in bulk                        | Rendering must interpolate                                                                       |
| `step` changes the state in place             | Fast, little garbage                             | Callers must copy anything they want to keep                                                     |
| At most 250 ms simulated per frame            | No freeze or sudden jump after a pause           | Hidden tabs pause the match, and very slow devices run it slowly. PvP will need another approach |
| Phaser's frame `delta` as the clock           | Smooth, already available                        | Phaser smooths and caps it, so match time can drift slightly from real time                      |
| Phaser's `AUTO` renderer                      | Still runs without WebGL                         | Phaser 4 deprecates Canvas, so avoid WebGL-only features or guard them                           |
| The balance script uses Vite's `runnerImport` | Runs TypeScript in Node with no extra dependency | Vite marks it experimental, so an upgrade could break the script                                 |
| Rendering has no automated tests              | No fake DOM or browser in CI                     | Check visual changes by running the game                                                         |
| TypeScript 6.0, not 7                         | Type-aware linting works                         | Slower compiler until `typescript-eslint` supports 7                                             |

## Build and deployment

`.github/workflows/ci.yml` runs formatting, lint, tests and the build on every pull request and on every push to `main`. If they pass on `main`, the same build is deployed to GitHub Pages at <https://badfrienderic.github.io/ancient-war/>.

The path `/ancient-war/` is set as `base` in `vite.config.ts` and must match the repository name.
