# Ancient War

A low-APM strategy game for the browser. The game is at version 0.8.1, and version 1.0 will be the public beta.

## Documents

- `docs/DESIGN.md`: the rules of the game as it is today. Items marked **(proposed)** are not agreed yet, here and in every other document.
- `docs/ROADMAP.md`: the way to 1.0, known problems and ideas. Move each part into `DESIGN.md` when it is built.
- `docs/experiments/`: one document for each experiment, with its reasons. When one is kept, say so in its first lines and describe its rules in `DESIGN.md`. When its rules change later, only change `DESIGN.md`.
- `docs/ARCHITECTURE.md`: how the code fits together and why.
- `docs/PHONE-TEST.md`: how to test loading and memory on a phone.
- `docs/art/ART.md`: the art style. `docs/art/VISUALS.md`: the plan for effects and art, which a separate session works on. `docs/art/ART-SETS.md`: how to switch between art styles. Anything new on the land should be replaceable by a set too: ask `fileSheet` before drawing it.
- `PATCH_NOTES.md`: what changed for players.

Put new documents into `docs`, not into the main folder.

## Commands

- `npm run dev`: dev server at `http://localhost:5173/ancient-war/`. It skips the start screen: add `?start` to see it
- `npm test`, `npm run lint`, `npm run format:check`, `npm run build`: what CI runs. All must pass before a change is done.
- `npm run balance`: play hundreds of automated matches and print a balance report. Add `-- 2000` for more matches. Run it after changing rules or stats.
- `npm run tune -- file.json`: write values exported from testing mode into `src/sim/data`.
- `npm run format`: fix formatting
- `npx vitest run tests/sim/rng.test.ts`: run one test file

`npm run build` includes type checking, and paints all pictures with an installed Chrome or Edge. Vite and Vitest do not check types themselves.

## Simulation (`src/sim`)

- Pure, deterministic TypeScript. No Phaser, no DOM, no imports from outside `src/sim`.
- No `Math.random`, clocks or timers. Use `src/sim/rng.ts`, and count time in ticks.
- No `**` or `Math` functions such as `sin` and `pow`, whose results can differ between browsers. `Math.sqrt`, `floor`, `min`, `max`, `abs` and `imul` are fine. Prefer whole numbers.
- State is plain JSON data. No classes, functions, Maps or `undefined`.
- Lint and `src/sim/tsconfig.json` enforce most of this. Do not disable those rules; move the code instead.
- Use `unitStats` for a unit's stats, not `rules.units`, because of buds. Use `combatStats` for a unit without its owner's buds.
- Use `buildingStats` for a building's cost and timer, which depend on who helps there.
- Use the helpers in `src/sim/data/elements.ts` for costs and incomes. Do not name single elements outside `src/sim/data`.
- Use `state.clock` for match time. `state.tick` also counts pauses and is only for commands and replays.
- A command that affects the enemy must not do so in `applyCommand`. Resolve it for both players together, as `resolveOrders` does.
- Treat both players identically. A test swaps the players and expects an exact mirror image.
- Every new number in the rules needs an entry in `src/sim/data/tunables.ts`, which also puts it in testing mode. Its limits must be safe together with every other value's limits.
- New rules need tests in `tests/sim`, run without a browser.

## Commands from players

Every player action, including the AI's, is a `Command` sent through `SimRunner.send`. Only testing mode uses `SimRunner.tune`. Nothing outside `src/sim` changes the state. Impossible commands are ignored, not errors, because the state can change before their tick arrives.

Scripted opponents (`src/ai`) also get only a `PlayerView`, so they cannot cheat.

## Rendering (`src/render`)

- Draws a `PlayerView` and sends commands. It makes no gameplay decisions.
- Never read the full `SimState` for display. If the player should see something new, add it to `src/sim/view.ts`.
- Use the rules passed in with the view, never `DEFAULT_RULES`. Testing mode can change them during a match.
- Use `canApply` to decide whether a button is available, so the screen and the rules always agree.
- Every picture goes through `sheets.ts`, and every new kind of sheet into `allSheets.ts`, so that the build paints it ahead. See "Pictures" in `docs/ARCHITECTURE.md`.
- Imports from `../sim` only, never from files inside it.
- Use `map.ts` for every position, and `roadPosition` to turn a unit's progress into a point. Keep `map.ts`, `artSets.ts`, `popupPosition.ts`, `ascensionTiming.ts`, `packing.ts`, `pictures.ts`, `sheetMemory.ts`, `placeOptions.ts`, `buildTabs.ts`, `chapters.ts`, `hutInfo.ts`, `infusionInfo.ts`, `infusionNumbers.ts`, `hutWork.ts`, `hutMoves.ts`, `arrivals.ts`, `reachLayout.ts`, `circlePlan.ts`, `championShape.ts`, `formPlan.ts`, `summonInfo.ts`, `lodgeChanges.ts`, `spotAim.ts`, `villagePlan.ts`, `treePlan.ts`, `treeMenuPlan.ts`, `effects/moments.ts`, `effects/trickMoments.ts`, `effects/giftMarks.ts`, `effects/infusionMoments.ts`, `effects/blows.ts`, `effects/cheer.ts`, `effects/castleHarm.ts`, `effects/numberPlan.ts`, `healthTrail.ts`, `effects/clash/story.ts`, `effects/clash/champion.ts`, `payoffs.ts`, `screenShake.ts`, `gathererTaps.ts`, `gathererInfo.ts`, `fightGroups.ts`, `fightInfo.ts`, `offering.ts`, `powerInfo.ts`, `powerMoments.ts`, `wrapText.ts`, `budInfo.ts`, `budMoments.ts`, `greatBudMoments.ts`, `ringParts.ts`, `gait.ts`, `rows.ts`, `sizes.ts`, `steps.ts`, `mends.ts`, `specialMoves.ts`, `settings.ts`, `hints/hintPlan.ts`, `sound/clip.ts`, `sound/sounds.ts`, `sound/soundPlan.ts`, `sound/giftCues.ts`, `sound/mixer.ts`, `sound/drumPlan.ts` and `overTheFront.ts` free of Phaser so they can be tested.
- Uses its own randomness for cosmetic effects, never the sim's RNG.
- **Art style:** draw everything new in Beast Cloaks 2 (`drawings/fine`) until Inked Beasts (IB) is released. Beast Cloaks 3 (`drawings/ink`) is archived: add nothing to it, and let it borrow from version 2. See "Which style to use" in `docs/art/ART.md`.
- To give something new a sound, see "Sound" in `docs/ARCHITECTURE.md`.
- Design for touch and small screens: text of at least 24 game pixels, tap targets of at least 88, nothing that needs hover.

## Phaser 4

Do not write Phaser code from memory; most examples online are for v3. Check these first:

- `node_modules/phaser/types/phaser.d.ts`: exact API
- `node_modules/phaser/skills/*/SKILL.md`: guides for the installed version
- `node_modules/phaser/changelog/v4/4.0/MIGRATION-GUIDE.md`: what changed from v3

Use named imports: `import { Scene } from 'phaser'`.

## Git and GitHub

- The owner does all pushing, pulling, opening and merging of pull requests. Never do these yourself.
- Whenever one is needed, ask for it clearly in your reply, with the exact commands in order and what to do on GitHub.
- Local branches and commits are yours to make.
- Start branches from `dev`, and ask for pull requests into `dev`. `main` is only for larger releases, because it updates the live page.

## Other conventions

- Add every change that players would notice to the "Next" section of `PATCH_NOTES.md`, in plain words. When it is released, turn that section into a numbered version, and put the same number into `package.json`. Count up in small steps, such as 0.8.2, until the owner says otherwise.
- Unit stats and match rules live in `src/sim/data`, not in logic.
- Dependencies are pinned to exact versions. Explain any new one before adding it.
- TypeScript stays on 6.0 until `typescript-eslint` supports 7.
