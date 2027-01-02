# Art sets

An art set replaces what the game draws with picture files, such as renders from Blender. You can switch between today's style and any set, to compare them in a real match.

**First version.** Every kind of picture below has been tested with files made from today's drawings, and one unit with two still pictures from Blender. Update this page when the work with real animations shows what should change.

## Trying a set

1. Run `npm run dev` and open the game.
2. Open **Testing mode** at the right edge, and choose an "Art style". The page loads again.

Or put the name into the address: <http://localhost:5173/ancient-war/?art=blender-trial>. On the live page, add `dev` as well: `?dev&art=blender-trial`.

**`moonlit-ink`** fills every folder below. [REVIEW.md](REVIEW.md) shows it, and [art/README.md](../../art/README.md) explains the scripts that made it.

**Beast Cloaks 2** is the style of the game, and [the one to use for anything new](ART.md#which-style-to-use). It is drawn by code, and has everything below including the new buildings. [Its own section](#a-second-style-drawn-by-code) explains it.

**Beast Cloaks 3** is archived, and still at `?art=beast-cloaks-3`. [Its own page](BEAST-CLOAKS-3.md) says what it has. It borrows the rest from Beast Cloaks 2, and gets no new drawings.

**Beast Cloaks 1,** the first version, is at `?art=beast-cloaks-1`. It also draws whatever a set doesn't have, so **a set with a single unit already works.** Below the choice, testing mode lists what comes from files, and any mistakes it found.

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

| Folders                                                                                                                                                   | Levels | Movements                                                                                 |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------- |
| `ember-dancer`, `wind-slinger`, `stone-bearer`, `tide-spear`                                                                                              | 1 to 3 | `idle`, `walk`, `attack`                                                                  |
| `stormcaller`, `ash-hound`, `spirit-healer`, `hawk-rider`, `ram-bearer`, `champion`, `champion-enemy`, `champion-awake`, `champion-awake-enemy`           | 1      | `idle`, `walk`, `attack`                                                                  |
| `ember-dancer-lodge`, `wind-slinger-lodge`, `stone-bearer-lodge`, `tide-spear-lodge`                                                                      | 1 to 3 | `idle`                                                                                    |
| `stormcaller-lodge`, `ash-hound-lodge`, `spirit-healer-lodge`, `hawk-rider-lodge`, `ram-bearer-lodge`, `champion-lodge`, `castle`, `castle-enemy`, `plot` | 1      | `idle`                                                                                    |
| `fire-site`, `water-site`, `earth-site`, `air-site`                                                                                                       | 1      | `idle`                                                                                    |
| `gatherer`, or one for each site: `fire-gatherer`, `water-gatherer`, `earth-gatherer`, `air-gatherer`                                                     | 1      | `idle`, `walk`, `work`, `wave`                                                            |
| `spirit-tree`: the trunk, the roots and the middle of the crown                                                                                           | 1      | `idle`: one picture                                                                       |
| `spirit-face`                                                                                                                                             | 1      | `idle`, `awake`, `roar`                                                                   |
| `fire-bough`, `water-bough`, `earth-bough`, `air-bough`                                                                                                   | 1      | `idle` (asleep), `one`, `two`, `three`, `four`                                            |
| `spirit-face-enemy`, `village-flags`, `moss-goat`, `butterfly`, `bird`, `river-fish`                                                                      | 1      | `idle`                                                                                    |
| `leaf-ear`                                                                                                                                                | 1      | `idle`, `hop`                                                                             |
| `altar`                                                                                                                                                   | 1      | `idle` (empty), `fire`, `water`, `earth`, `air`                                           |
| `fire-basket`, `water-basket`, `earth-basket`, `air-basket`                                                                                               | 1      | `idle`: the first picture is empty, the last one full. `full`: what moves once it is full |

What grows on the Spirit Tree. Ordinary matches don't show it yet, but [mockups/tree.html](../../mockups/tree.html) does:

| Folders                                                                                                                           | Movements                                                        |
| --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `fire-army-bud`, `fire-army-great-bud`, `fire-village-bud`, `fire-village-great-bud`, and the same for `water`, `earth` and `air` | `idle` (closed), `opening`: the last picture is the open blossom |
| `fire-fruit`, `water-fruit`, `earth-fruit`                                                                                        | `idle`: from small and grey to grown, `ripe`                     |

Buildings from [BUILDINGS.md](../experiments/BUILDINGS.md), all with one level. The game doesn't show them yet, see [the handover](#for-the-gameplay-session-the-new-buildings):

| Folders                                                                                                                     | Movements                                                  |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `watchfire`, `watchfire-enemy`                                                                                              | `idle`, `throw`                                            |
| `watchfire-bolt`                                                                                                            | `idle`, flying to the right                                |
| `healing-pool`, `healing-pool-enemy`                                                                                        | `idle`, `heal`                                             |
| `war-drums`                                                                                                                 | `idle`, `beat`                                             |
| `wind-market`                                                                                                               | `idle`, `trade`                                            |
| `beast-nest`, `beast-nest-enemy`                                                                                            | `idle`, `warm`, `cracked`, `opening`, `hatch`              |
| `beast`, `beast-enemy`                                                                                                      | `idle`, `walk`, `attack`                                   |
| `frost-spirit`, `sand-worm`, `grove-giant`                                                                                  | `idle`, `walk`, `attack`, `arrive`, `fall`                 |
| `tide-shaman`, `magma-golem`, `mammoth-rider`, `thunderbird`                                                                | `idle`, `walk`, `attack`, `arrive`, `fall`                 |
| `champion-tide-staff`, `champion-burning-fists`, `champion-great-lance`, `champion-lightning-spears`, and all with `-enemy` | `idle`, `walk`, `attack`                                   |
| `ritual-ground`                                                                                                             | `idle`, a single picture without stones                    |
| `ritual-stone`                                                                                                              | `idle` (asleep), `awake`                                   |
| `mirror-pool`, `mirror-pool-enemy`                                                                                          | `idle`, `ready`, `copy`                                    |
| `sleeping-giant`, `sleeping-giant-enemy`                                                                                    | `idle` (asleep), `wake`, `awake` (two blows)               |
| `sky-sling`                                                                                                                 | `idle`, `throw`                                            |
| `thunderhead`, `thunderhead-enemy`                                                                                          | `idle` (a small cloud), `growing`, `dark`, `ready`, `gone` |
| `reach-mark`, `reach-mark-enemy`                                                                                            | `idle` (gold), `fire`, `water`, `earth`, `air`             |
| `reach-end`, `reach-end-enemy`                                                                                              | the same                                                   |
| `neighbour-mark`, `neighbour-link`                                                                                          | the same                                                   |

- **Special units have a folder for the enemy too:** `ash-hound-enemy`, `spirit-healer-enemy`, `hawk-rider-enemy` and `ram-bearer-enemy`, because their cloth has the colour of their side. Without one, both sides look the same. `ram-bearer` is the Moss Ram.
- **Beast Cloaks 2 has more movements for them:** `cheer` and `fall` for all, `fly` and `land` for the hawk, and `push` for the ram. Sets of picture files can't have these yet, and show `walk` or `idle` instead. `specialMoves.ts` decides which one to show.
- **Only `idle` is required.** A missing movement shows `idle`, a missing level the one below, and a missing folder today's drawing.
- Every style without a Spirit Tree or creatures of its own borrows them from Beast Cloaks 2. Without `awake` and `roar` in `spirit-face`, light wakes the tree.
- **Units of a set don't wear their gifts,** because the game can't know where their hands are. This also goes for special units and beasts from files. A small sign beside their element shows the gift instead.
- Without baskets of its own, a set borrows those of Beast Cloaks 2. Without `full`, a full one shows the last picture of `idle`.
- **The Spirit Tree is made of layers:** the trunk, four boughs and the face, each with its feet where the whole tree stands. Both players have the same trunk and boughs, and the enemy's are smaller. `height` is the one for your tree.
- Without `champion-awake` and `champion-awake-enemy`, champions don't change at the last Ascension. Only Inked Beasts has them.
- Without `champion-enemy`, both champions look the same. The enemy's castle doesn't fall back to yours.
- **Pictures** are named with numbers. They may start at any number and have leading zeros, as Blender names them.
- **`land`** is 1280 x 720 game pixels, so render it at 1920 x 1080 or more. The road, river, plots and sites must be where they are today, because `map.ts` decides where units walk. Trees, paths, the square around the Spirit Tree, huts and fences are part of it.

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
| The whole Spirit Tree  | 299           | 273               |          |
| Buds, as you choose    | 42            | 20                |          |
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
| `wave` of a gatherer                  | 1.4 seconds. Without it, whoever wants to come to your village only hops                                                    |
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

## A second style drawn by code

Beast Cloaks 2 needs no files. A style like this is a `DrawnStyle`: a function that gives the movements of each folder above, and one that paints the land. `fileSheet` asks it first, so whatever can show an art set can show a style too.

- **The drawings** are in `src/render/drawings/fine`. `set.ts` lists them with their sizes and numbers of pictures, and `brush.ts` has the shared tools.
- **It is the style for everyone,** because `main.ts` calls `useDrawnStyle(FINE)` before the game starts. Testing mode calls `useDrawnStyle(null)` for version 1 and for sets of files. To go back to version 1, remove the line in `main.ts`.
- **After changing a drawing,** open `/ancient-war/mockups/fine/measure.html` on the dev server and copy its numbers into `extents.ts`. Otherwise parts of the drawing can be cut off.
- **[mockups/beast-cloaks-2-set.html](../../mockups/beast-cloaks-2-set.html)** shows versions 1 and 2 side by side.

**Units wear gifts** from level 2 on, and beasts that of their nest. `drawings/fine/wearing.ts` draws each gift for any body, and `gifts.ts` and the drawings of special units say where it goes. Each gift is a texture of its own, which replaces the one without a gift, and is only drawn when someone has it. [mockups/gifts.html](../../mockups/gifts.html) shows those of basic units, and [mockups/infusions.html](../../mockups/infusions.html) every gift on everyone, with what gifts do in a fight. That second part is drawn around units, so it also works with units from a set.

**Memory:** empty edges are cut off, and sheets that nobody sees are let go when memory is short. A basic unit at level 1 takes about 4 to 5 MB in Beast Cloaks 2. Fewer pictures or a lower `SHARP` in `set.ts` would save more. The build paints this style ahead, so players load it as files. A new style is drawn while the game runs, until it is [added to the build](../ARCHITECTURE.md#pictures).

### Inked Beasts in code

[Inked Beasts](INKED-BEASTS.md) is a third such style, in `src/render/drawings/beasts`. It borrows from Beast Cloaks 2 whatever it lacks.

- **`inkBrush.ts`** paints every animal twice: first a thick dark outline around all of it, then the drawing itself. Use `brush.outer` to leave something out of the outline.
- **`motion.ts`** has every pose, and what hangs on a body and arrives late. **`kit.ts`** puts a picture together.
- **One file for each animal:** `fox.ts`, `bird.ts`, `bear.ts`, `jellyfish.ts`, `lion.ts` and `crocodile.ts`. The champions share `heroes.ts`. A level only adds to the list at the top of its file.
- **`thrown.ts`** has what flies through the air. A style can give any unit such a weapon, with `thrown` in its `DrawnStyle`. `ticks` says how long it flies, and the attack begins that much earlier.
- **After changing a drawing,** open `/ancient-war/mockups/beasts/measure.html` and copy its numbers into `extents.ts`.

## The new buildings

The game shows a building with its pictures if the style has them. Beast Cloaks 2 has pictures of all of them. The game no longer uses `wind-market`. The other styles show the simple stand-ins of `hutArt.ts`. `HutPictures.ts` shows the pictures, and `hutMoves.ts` decides which one and when. Change the times there if a drawing changes.

| Folder           | When each one plays                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `watchfire`      | `throw` takes about 0.9 seconds, and the fire leaves after 40% of it. Then `watchfire-bolt` flies, turned towards its target |
| `healing-pool`   | `heal` about 1 second                                                                                                        |
| `war-drums`      | `beat` about 1.2 seconds. The blow lands after 48%                                                                           |
| `wind-market`    | `trade` about 1.6 seconds. It always shows Fire becoming Water, so keep the floating symbols that say what was really traded |
| `beast-nest`     | `idle`, `warm`, `cracked` and `opening` for the four quarters of the wait, then `hatch` for 2.5 seconds                      |
| `beast`          | Like a unit. It is wider than a champion, and its blow lands at the usual moment                                             |
| `mirror-pool`    | `ready` while it waits for an enemy, `copy` for 1.5 seconds                                                                  |
| `sleeping-giant` | `wake` once in 1.5 seconds, and backwards to fall asleep. `awake` repeats: the fists land after 20% and 70%                  |
| `thunderhead`    | By how far the cloud has grown. `gone` while its storm crosses the valley, so only what held the cloud is left               |
| `sky-sling`      | `throw` about 1.2 seconds. Whoever it throws leaves after 46%                                                                |

- Every `idle`, and the stages of the egg, take 2 seconds and repeat.
- The pictures for both players have banners, so they don't get the ring or square of a stand-in.
- **Beasts and copies on the road are done.** `unitArt.ts` shows the beast of a style, or the enlarged champion without one. Copies look like water in every style, made by `watery` in `drawings/watery.ts`. Their pictures are prepared while a nest or a pool stands, so nothing needs to be added.
- Only what is built is loaded, or drawn a little each frame. A single picture is shown until it is ready.
- A card shows the first frame of `idle`, which has a small texture of its own.
- **The symbols of the three tabs are done too,** in `BuildMenu.ts`.

### The ritual circle

- `arrive` plays once when a creature appears, and `fall` when it falls. The Frost Spirit melts and the Sand Worm digs itself down with effects of their own, in `effects/falls/summons.ts`.
- Both players use the same pictures of creatures. The light on the ground shows whose they are.
- `CircleView.ts` places six `ritual-stone` around the ground. Every style without pictures of its own borrows those of Beast Cloaks 2.
- **The pictures are simple on purpose:** a clear outline, and a walk and an attack that are easy to read. The later art phase polishes them.

### Marks for reach and neighbours

`LandMarks` in `src/render/LandMarks.ts` shows them in every style.

- Without an element (`null`), marks are gold. That suits the preview of a tab, which isn't about one building yet.
- Yours are smooth stones, and the enemy's are fangs that lie further out.
- Where several defences reach, the marks of their elements take turns. `reachLayout.ts` decides where each one goes.
- The colour on the road itself isn't part of it. The marks are clear without it.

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
