# Ancient War

A low-APM strategy game for the browser. `DESIGN.md` says what we are building, and items marked **(proposed)** there are not agreed yet. `ARCHITECTURE.md` says how the code fits together and why. `ART.md` describes the art style. `DESIGN-V2.md` plans the next version, which is not built yet. Move each part into `DESIGN.md` when it is. `VISUALS.md` is the plan for effects and art, which a separate session works on.

## Commands

- `npm run dev`: dev server at `http://localhost:5173/ancient-war/`
- `npm test`, `npm run lint`, `npm run format:check`, `npm run build`: what CI runs. All must pass before a change is done.
- `npm run balance`: play hundreds of automated matches and print a balance report. Add `-- 2000` for more matches. Run it after changing rules or stats.
- `npm run art`: redraw the SVGs in `src/render/assets` after changing `art/`. Never edit those SVGs by hand.
- `npm run format`: fix formatting
- `npx vitest run tests/sim/rng.test.ts`: run one test file

`npm run build` includes type checking. Vite and Vitest do not check types themselves.

## Simulation (`src/sim`)

- Pure, deterministic TypeScript. No Phaser, no DOM, no imports from outside `src/sim`.
- No `Math.random`, clocks or timers. Use `src/sim/rng.ts`, and count time in ticks.
- No `**` or `Math` functions such as `sin` and `pow`, whose results can differ between browsers. `Math.sqrt`, `floor`, `min`, `max`, `abs` and `imul` are fine. Prefer whole numbers.
- State is plain JSON data. No classes, functions, Maps or `undefined`.
- Lint and `src/sim/tsconfig.json` enforce most of this. Do not disable those rules; move the code instead.
- Use `combatStats` for a unit's stats, not `rules.units`, because champions have upgrades.
- Use `buildingStats` for a building's cost and timer. A `BuildingType` can be a shrine, which is not a unit.
- Use the helpers in `src/sim/data/elements.ts` for costs and incomes. Do not name single elements outside `src/sim/data`.
- Use `state.clock` for match time. `state.tick` also counts pauses and is only for commands and replays.
- A command that affects the enemy must not do so in `applyCommand`. Resolve it for both players together, as `resolveAbilities` does.
- Treat both players identically. A test swaps the players and expects an exact mirror image.
- New rules need tests in `tests/sim`, run without a browser.

## Commands from players

Every player action, including the AI's, is a `Command` sent through `SimRunner.send`. Nothing outside `src/sim` changes the state. Impossible commands are ignored, not errors, because the state can change before their tick arrives.

Scripted opponents (`src/ai`) also get only a `PlayerView`, so they cannot cheat.

## Rendering (`src/render`)

- Draws a `PlayerView` and sends commands. It makes no gameplay decisions.
- Never read the full `SimState` for display. If the player should see something new, add it to `src/sim/view.ts`.
- Use `canApply` to decide whether a button is available, so the screen and the rules always agree.
- Imports from `../sim` only, never from files inside it.
- Use `map.ts` for every position, and `roadPosition` to turn a unit's progress into a point. Keep `map.ts`, `popupPosition.ts`, `placeOptions.ts` and `stacks.ts` free of Phaser so they can be tested.
- Uses its own randomness for cosmetic effects, never the sim's RNG.
- Design for touch and small screens: text of at least 24 game pixels, tap targets of at least 88, nothing that needs hover.

## Phaser 4

Do not write Phaser code from memory; most examples online are for v3. Check these first:

- `node_modules/phaser/types/phaser.d.ts`: exact API
- `node_modules/phaser/skills/*/SKILL.md`: guides for the installed version
- `node_modules/phaser/changelog/v4/4.0/MIGRATION-GUIDE.md`: what changed from v3

Use named imports: `import { Scene } from 'phaser'`.

## Other conventions

- Add every change that players would notice to the "Next" section of `PATCH_NOTES.md`, in plain words. When it is released, turn that section into a numbered version.
- Unit stats and match rules live in `src/sim/data`, not in logic.
- Dependencies are pinned to exact versions. Explain any new one before adding it.
- TypeScript stays on 6.0 until `typescript-eslint` supports 7.
