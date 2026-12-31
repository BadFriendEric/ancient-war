# Art style

**On its way out.** A cartoon tribal style will replace this one. See [VISUALS.md](VISUALS.md). Until then, this describes the art in the game.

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

- An ordinary unit is about 70 units tall and the champion about 120. The road draws them at 0.65, and buildings and buttons a little smaller.
- Unit pictures share one frame, with the feet at the same point. If `FRAME` in `art/build.mjs` changes, update `FEET` in `src/render/unitArt.ts`.

## Not drawn yet

Castles, buildings, the land, resource icons, ability effects and movement. The valley screen draws simple stand-ins for them in `src/render/scenery.ts` and `Terrain.ts`.
