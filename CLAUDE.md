# Ancient War

A low-APM strategy game for the browser. `DESIGN.md` says what we are building, and items marked **(proposed)** there are not agreed yet. `ARCHITECTURE.md` says how the code fits together and why.

## Commands

- `npm run dev`: dev server at `http://localhost:5173/ancient-war/`
- `npm test`, `npm run lint`, `npm run format:check`, `npm run build`: what CI runs. All must pass before a change is done.
- `npm run format`: fix formatting
- `npx vitest run tests/sim/rng.test.ts`: run one test file

`npm run build` includes type checking. Vite and Vitest do not check types themselves.

## Simulation (`src/sim`)

- Pure, deterministic TypeScript. No Phaser, no DOM, no imports from outside `src/sim`.
- No `Math.random`, clocks or timers. Use `src/sim/rng.ts`, and count time in ticks.
- No `**` or `Math` functions such as `sin` and `pow`, whose results can differ between browsers. `Math.sqrt`, `floor`, `min`, `max`, `abs` and `imul` are fine. Prefer whole numbers.
- State is plain JSON data. No classes, functions, Maps or `undefined`.
- Lint and `src/sim/tsconfig.json` enforce most of this. Do not disable those rules; move the code instead.
- New rules need tests in `tests/sim`, run without a browser.

## Commands from players

Every player action, including the AI's, is a `Command` sent through `SimRunner.send`. Nothing outside `src/sim` changes the state.

## Rendering (`src/render`)

- Reads sim state and draws it. It makes no gameplay decisions.
- Imports from `../sim` only, never from files inside it.
- Uses its own randomness for cosmetic effects, never the sim's RNG.
- Design for touch and small screens: large text and tap targets, nothing that needs hover.

## Phaser 4

Do not write Phaser code from memory; most examples online are for v3. Check these first:

- `node_modules/phaser/types/phaser.d.ts`: exact API
- `node_modules/phaser/skills/*/SKILL.md`: guides for the installed version
- `node_modules/phaser/changelog/v4/4.0/MIGRATION-GUIDE.md`: what changed from v3

Use named imports: `import { Scene } from 'phaser'`.

## Other conventions

- Unit and building stats live in data files, not in logic.
- Code marked `PLACEHOLDER` exists only to prove the scaffold works. Remove it when gameplay replaces it.
- Dependencies are pinned to exact versions. Explain any new one before adding it.
- TypeScript stays on 6.0 until `typescript-eslint` supports 7.
