# Art sets

An art set replaces what the game draws with picture files, such as renders from Blender. You can switch between today's style and any set, to compare them in a real match.

**First version.** Every kind of picture below has been tested with files made from today's drawings, and one unit with two still pictures from Blender. Update this page when the work with real animations shows what should change.

## Trying a set

1. Run `npm run dev` and open the game.
2. Open **Testing mode** at the right edge, and choose an "Art style". The page loads again.

Or put the name into the address: <http://localhost:5173/ancient-war/?art=blender-trial>. On the live page, add `dev` as well: `?dev&art=blender-trial`.

**`moonlit-ink`** fills every folder below. [REVIEW.md](REVIEW.md) shows it, and [art/README.md](../../art/README.md) explains the scripts that made it.

**Beast Cloaks,** today's style, is always there. Below the choice, testing mode lists what comes from files, and any mistakes it found. Everything else keeps its look from today, so **a set with a single unit already works.**

## How the two kinds of art differ

|                       | Beast Cloaks                        | An art set                                                                            |
| --------------------- | ----------------------------------- | ------------------------------------------------------------------------------------- |
| Made by               | Code in `src/render/drawings`       | Any program that saves pictures                                                       |
| Files                 | None. The game draws while it loads | `.webp` or `.png` with a transparent background                                       |
| Size                  | Drawn at exactly the size it needs  | Rendered larger, and made smaller by the game                                         |
| Pictures per movement | Fixed in the code                   | As many as there are files                                                            |
| Feet, stride and blow | Known by the code                   | Given in `info.json`                                                                  |
| Download              | Nothing                             | Every picture. This matters once a set is for all players, see [below](#good-to-know) |

Both end up in the same kind of texture, so the rest of the game can't tell them apart. **3D models such as `.blend` or `.glb` can't be shown directly.** Render them to pictures first.

## Adding a set

Create folders like these. No code or list has to change.

```
art/sets/<name of the set>/
  land.webp                     optional, the whole background
  ember-dancer/
    1/                          the level
      info.json
      idle/0001.webp, 0002.webp ...
      walk/0001.webp ...
      attack/0001.webp ...
  ember-dancer-lodge/
    1/
      info.json
      idle/0001.webp ...
```

| Folders                                                                                               | Levels | Movements                                       |
| ----------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------- |
| `ember-dancer`, `wind-slinger`, `stone-bearer`, `tide-spear`                                          | 1 to 3 | `idle`, `walk`, `attack`                        |
| `stormcaller`, `champion`, `champion-enemy`                                                           | 1      | `idle`, `walk`, `attack`                        |
| `ember-dancer-lodge`, `wind-slinger-lodge`, `stone-bearer-lodge`, `tide-spear-lodge`                  | 1 to 3 | `idle`                                          |
| `stormcaller-lodge`, `champion-lodge`, `castle`, `castle-enemy`, `plot`                               | 1      | `idle`                                          |
| `fire-site`, `water-site`, `earth-site`, `air-site`                                                   | 1      | `idle`                                          |
| `gatherer`, or one for each site: `fire-gatherer`, `water-gatherer`, `earth-gatherer`, `air-gatherer` | 1      | `idle`, `walk`, `work`                          |
| `great-lodge`                                                                                         | 1      | `idle`, `awake`, `roar`                         |
| `altar`                                                                                               | 1      | `idle` (empty), `fire`, `water`, `earth`, `air` |

- **Only `idle` is required.** A missing movement shows `idle`, a missing level the one below, and a missing folder today's drawing.
- Without `champion-enemy`, both champions look the same. The enemy's castle doesn't fall back to yours.
- **Pictures** are named with numbers. They may start at any number and have leading zeros, as Blender names them.
- **`land`** is 1280 x 720 game pixels, so render it at 1920 x 1080 or more. The road, river, plots and sites must be where they are today, because `map.ts` decides where units walk. Trees and paths are part of it.

`info.json` says how to place the pictures:

```json
{ "height": 121, "feet": [189, 292], "stride": 90, "blow": 1 }
```

| Value    | For              | Meaning                                                                                                                    |
| -------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `height` | Everything       | How tall a **whole picture** is in the game, with the empty space around it. In game pixels: the screen is 720 tall        |
| `feet`   | Everything       | Where it touches the ground, in pixels of the picture, from its top left corner. For buildings, the middle of the doorstep |
| `stride` | Units, gatherers | How far it gets with one round of `walk`, in game pixels. If feet slide, change this                                       |
| `blow`   | Units            | Which attack picture shows the hit, counted from 0 whatever the files are called                                           |

## Sizes to aim for

These are the pictures of today's style, in game pixels. A new style can differ, but should fill about the same space, because buttons, health bars and symbols are placed around it.

| What                   | Whole picture | Feet from the top | Stride   |
| ---------------------- | ------------- | ----------------- | -------- |
| Units, level 1         | 111 to 121    | 104 to 114        | 32 to 61 |
| Units, level 3         | 180 to 205    | 162 to 185        | 36 to 50 |
| Champion               | 179           | 172               | 67       |
| Stormcaller            | 224           | 198               | 60       |
| Lodges, level 1        | 94            | 78                |          |
| Lodges, level 3        | 138 to 141    | 122 to 125        |          |
| Champion's lodge, plot | 136           | 118               |          |
| Castles                | 162           | 142               |          |
| Gathering sites        | 122           | 100               |          |
| Great lodge            | 124           | 118               |          |
| Altar                  | 98            | 87                |          |
| Gatherers              | 78            | 68                | 24       |

## Rendering the pictures

- **One camera for all pictures in a folder.** They need the same size, and the feet stay at the same point, also in an attack. Leave room for the weapon at its furthest.
- **Units and gatherers face right.** The game flips them, so avoid writing and one-sided signs.
- **No ring under units.** The game adds the one that shows whose unit it is.
- **Loops:** the last picture leads into the first. Don't repeat the first one at the end.
- **Size:** at least 1.5 times `height`. Larger pictures are made smaller, and smaller ones look blurry.
- **How many:** today's units have 12 pictures for `idle`, 12 for `walk` and 14 to 22 for `attack`. Buildings have 16. More look smoother, but need more memory.

| Movement                              | How long it takes                                                                                                           |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `idle`, and the elements of the altar | 2 seconds                                                                                                                   |
| `walk`                                | As long as it takes to cover the `stride`                                                                                   |
| `attack`                              | From 0.9 seconds for a champion and 1.1 for an Ember Dancer, to 2.2 for a Tide Spear. The blow always lands after 46% of it |
| `work` of a gatherer                  | About 1.6 seconds                                                                                                           |
| `awake`, while someone evolves        | 2 seconds, again and again                                                                                                  |
| `roar`, when they come out            | 0.9 seconds, once                                                                                                           |

The pictures before and after the `blow` are fitted around that moment, so a slow swing with many pictures before the hit is fine.

## What to look at

Compare in a real match, not only in close-up:

1. Can you tell the units apart in a crowd, also when the enemy's are flipped?
2. Do the feet stand on the ring, and do they slide while walking?
3. Does the weapon hit when the target flashes?
4. Do new and old pictures fit together, and do both fit the effects?

`npm test` checks every set in the folder for mistakes.

## What a set can't replace yet

- **Effects and element colours.** They are drawn from many small pieces, and keep today's shapes and colours.
- **The clash.** Its champions are put together from separate parts that move on their own.
- **The cards of an Ascension,** menus, and the symbols of the elements.
- **Small extras:** totems, pennants, seeds, and the signs on the backs of gatherers. The signs follow the movements of today's gatherers.

These need work of their own for a new style, so it should be chosen first.

## Good to know

- Every picture stays in git for good. Try things out in a folder outside `art/sets`, and add only what is worth comparing.
- Ordinary players never download a set, but anyone can open it on the live page with `?dev`.
- **Before a set becomes the style for everyone,** its pictures should be packed into a few large files. Hundreds of single ones load slowly over the internet.
- The code: `src/render/artSets.ts` finds the pictures, `src/dev/artFiles.ts` loads them, and `src/render/fileArt.ts` turns them into textures. Whoever shows something asks `fileSheet` first, and draws it otherwise.
