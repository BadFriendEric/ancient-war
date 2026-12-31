# Art sets

An art set replaces drawn units with picture files, such as renders from Blender. You can switch between sets to compare them in a real match.

**First version.** It has been tried with two still pictures of one unit. Update this page when the work with real animations shows what should change.

## Trying a set

1. Run `npm run dev` and open the game.
2. Open **Testing mode** at the right edge, and choose a set under "Art of the units". The page loads again.

Or put the name into the address: <http://localhost:5173/ancient-war/?art=blender-trial>. On the live page, add `dev` as well: `?dev&art=blender-trial`.

Below the choice, testing mode lists which units come from files, and any mistakes it found. The game draws everything else, so **a set with a single unit already works.**

## Adding a set

Create folders like these. No code or list has to change.

```
art/sets/<name of the set>/
  ember-dancer/
    1/                  the level
      unit.json
      idle/0.webp, 1.webp, 2.webp ...
      walk/0.webp, 1.webp ...
      attack/0.webp, 1.webp ...
```

- **Units:** `ember-dancer`, `wind-slinger`, `stone-bearer`, `tide-spear`, `stormcaller` and `champion`. `champion-enemy` is optional, for an enemy champion with colours of its own.
- **Levels:** `1`, `2` and `3`. A missing level shows the one below. The Stormcaller and champions only need `1`.
- **Movements:** only `idle` is required. Without `walk` or `attack`, the unit shows its idle pictures instead.
- **Pictures:** `.webp` or `.png` with a transparent background, named with numbers. The game counts them itself, so use as many as you like.

`unit.json` says how to place them:

```json
{ "height": 121, "feet": [189, 292], "stride": 90, "blow": 1 }
```

| Value    | Meaning                                                                                                                 |
| -------- | ----------------------------------------------------------------------------------------------------------------------- |
| `height` | How tall a **whole picture** is on the road, in game pixels, with the empty space around the unit. The game is 720 tall |
| `feet`   | The point between the feet, in pixels of the picture, from its top left corner                                          |
| `stride` | How far it gets on the road with one round of `walk`, in game pixels. If feet slide, change this                        |
| `blow`   | The number of the attack picture in which the weapon hits. The first picture is 0                                       |

## Rendering the pictures

- **One camera for all pictures of a unit.** They need the same size, and the feet stay at the same point, also in an attack. Leave room for the weapon at its furthest.
- **Face right.** The game flips the enemy, so avoid writing and one-sided signs.
- **No shadow and no ring.** The game adds the ring that shows whose unit it is.
- **Loops:** the last picture of `idle` and `walk` leads into the first. Don't repeat the first one at the end.
- **Size:** an Ember Dancer is about 90 game pixels tall without her weapon. Render at 1.5 times `height` or more. Larger pictures are made smaller, and smaller ones look blurry.
- **How many:** today's units have 12 pictures for `idle`, 12 for `walk` and 14 to 22 for `attack`. More look smoother, but need more memory.

| Movement | How long it takes                                                                                                           |
| -------- | --------------------------------------------------------------------------------------------------------------------------- |
| `idle`   | 2 seconds                                                                                                                   |
| `walk`   | As long as it takes to cover the `stride`                                                                                   |
| `attack` | From 0.9 seconds for a champion and 1.1 for an Ember Dancer, to 2.2 for a Tide Spear. The blow always lands after 46% of it |

The pictures before and after the `blow` are fitted around that moment, so a slow swing with many pictures before the hit is fine.

## What to look at

Compare in a real match, not only in close-up:

1. Can you tell the units apart in a crowd, also when the enemy's are flipped?
2. Do the feet stand on the ring, and do they slide while walking?
3. Does the weapon hit when the target flashes?
4. Does it fit the effects? They keep today's colours and shapes.

`npm test` checks every set in the folder for mistakes.

## What a set can't replace yet

- Lodges, gatherers, gathering sites, castles and the land
- Element colours and effects
- The champions in the clash, and the pictures on the cards of an Ascension

These wait until units work well and a style is chosen.

## Good to know

- Sets are part of the project, so every picture stays in git for good. Try things out in a folder outside `art/sets`, and add only what is worth comparing.
- Ordinary players never download them, but anyone can open them on the live page with `?dev`. Delete the sets that lost once a style is chosen.
- The code is in `src/render/artSets.ts`, `src/dev/artFiles.ts` and `src/render/unitArt.ts`.
