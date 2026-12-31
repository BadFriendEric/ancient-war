# Art style

Mosaic: warm, muted stone colours, dark outlines and visible tiles. Chosen for now, and may change.

## Rules

- **Type by outline.** Each unit type must be recognisable as a black silhouette.
- **Player by more than colour.** Blue has round crests and disc emblems. Red has spikes and chevrons. Blue is always lighter than red, so they also differ in greyscale.
- **Light ground.** Outlines are dark, so units need a light surface behind them.
- **Calm tiles.** Phones show the game at about half size, where small or high-contrast tiles turn to noise.
- Everyone faces right in the files. The game flips the enemy.

## Making changes

The SVGs in `src/render/assets` are generated. Change the files below, then run `npm run art`.

| File            | Holds                                |
| --------------- | ------------------------------------ |
| `art/style.mjs` | Colours, outline width and tile size |
| `art/units.mjs` | The shapes of each unit              |
| `art/build.mjs` | How shapes become SVGs               |

Interface colours are in `src/render/style.ts`. `PLAYER_COLORS` there should stay close to the team colours in `art/style.mjs`.

`mockups/art-styles.html` shows the three styles that were compared.

## Sizes

- An ordinary unit is about 70 units tall and the champion about 120. The lane draws them at 0.8.
- Unit pictures share one frame, with the feet at the same point. If `FRAME` in `art/build.mjs` changes, update `FEET` in `src/render/unitArt.ts`.

## Not drawn yet

Bases, buildings, resource icons, ability effects and movement. Backgrounds wait until the screen layout is decided.
