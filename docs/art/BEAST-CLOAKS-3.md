# Beast Cloaks 3

The next art style: **Moonlit ink with more colour**. The owner chose it on 1 January 2027 from four styles and then three designs for the Ember Dancer. It is unfinished, and only testing mode shows it. Everything it doesn't have yet comes from Beast Cloaks 2.

- **Try it:** choose "Beast Cloaks 3 (unfinished)" in testing mode, or open `?art=beast-cloaks-3`.
- **See what is done:** `/ancient-war/mockups/beast3/overview.html` on the dev server.
- **See one kind of unit in a fight:** `/ancient-war/mockups/battle.html?art=beast-cloaks-3&level=1&only=melee#Skirmish`. Change the 3 to a 2 to compare.

## The look

The rules in [ART.md](ART.md) still count, except "No outlines". What is new:

- **Shadows of ink, colours that survive the night.** Each form goes from a rich colour into near black, with the strokes of a dry brush.
- **Light from two sides.** The moon draws a cool line around the back, and whatever burns lights the front.
- **Bone stays bright.** In the first try the skulls were grey, and a crowd became one dark clump. The skull is the lightest large shape of every unit.
- **Each element has its own light.** Fire, water, wind and moss light the front of whoever carries them, and the eyes glow in the same way.
- **No fan of upright feathers around a head,** because that is the dress of real peoples. The crest of the Wind Slinger lies flat and points back, like that of a secretary bird.
- **The ground is of middle brightness,** so that dark figures and glowing things both stand out. No outlines on it, and nothing glows.
- **Huts are low domes over ribs.** The earlier ones looked like tipis, and we don't borrow from real peoples.
- **Hidden faces.** Only eyes show. The owner didn't like visible faces.
- **A fantasy, but a somewhat realistic world.** Real animals, real materials, and weight in every step. Nothing alien.
- **Cloth, hair and fire follow the movement.** They swing and arrive late, because each movement is played for a while before its pictures are taken.

## What needs what

The owner approved this list and its order on 1 January 2027.

**Redesign** means a new body, pose and movement. **Repaint** means the idea stays, and the painting and movement are new.

| What                                                        | Needs    | Why                                                                                                                     |
| ----------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| Ember Dancer, level 1                                       | Done     | A great hound with two torches                                                                                          |
| Tide Spear, level 1                                         | Done     | A horn like the moon, scales and a red scarf. Both hands hold the spear                                                 |
| Wind Slinger, level 1                                       | Done     | A bird with a long beak and a swept-back crest. Its arms are wings                                                      |
| Stone Bearer, level 1                                       | Done     | A giant under a bull's skull, with a standing stone on its back and fists of rock                                       |
| Ember Dancer, levels 2 and 3                                | Redesign | Must grow out of the new level 1. Keep the wheel of fire                                                                |
| Tide Spear, 2 and 3                                         | Redesign | Grow out of level 1. Keep the long horn and the wave                                                                    |
| Wind Slinger, 2 and 3                                       | Redesign | Grow out of level 1. Keep the long beak and the whirlwind                                                               |
| Stone Bearer, 2 and 3                                       | Redesign | Grow out of level 1. Keep the very wide horns and the mountain                                                          |
| Stormcaller                                                 | Redesign | Looks like a Wind Slinger on a cloud. Becomes **the flying fox** from the Ember Dancer mockup                           |
| Champions                                                   | Redesign | The most important figure, and it stands on tiny legs. Keep the antlers with four elements, and "the skull is its face" |
| Spirit Healer                                               | Repaint  | A clear outline already, but stiff cloth                                                                                |
| Hawk Rider                                                  | Repaint  | The Great Hawk was chosen by the owner. It needs real feathers and wing beats                                           |
| Moss Ram                                                    | Repaint  | Strong shape. It needs wool, moss and weight                                                                            |
| Ash Hound                                                   | Repaint  | The owner's favourite. Keep the shape. Must stay clearly different from the Ember Dancer's hound                        |
| The beast from the nest                                     | Repaint  | Strong idea, flat body                                                                                                  |
| Lodges, 1 to 3, and special lodges                          | Repaint  | Hides over ribs still work, but need the new skulls, real hide and things that move                                     |
| Castles                                                     | Redesign | Flat front like a stage set. The final blow falls here, so it deserves depth                                            |
| Gathering sites                                             | Repaint  | Good ideas with plain surfaces. The stone ones need more shape                                                          |
| Gatherers                                                   | Redesign | Simple dolls, and always on screen                                                                                      |
| Spirit Tree, boughs and faces                               | Repaint  | The owner likes it. The leaves look like paper cutouts                                                                  |
| Watchfire, pool, drums, nest, giant and the other buildings | Repaint  | The newest designs, and the best of version 2                                                                           |
| The land: road, river, trees, huts                          | Done     | Evening on your side, night on the enemy's. The road and the river lie lower than the grass                             |
| Effects of hits: flames, spikes, whirlwinds                 | Done     | Ink behind, the colour of the element on it, and a hot heart                                                            |
| Effects of powers and gifts: the herd, spirits, blazes      | Redesign | Still flat. They use the champion's skull, so they come after the champions                                             |
| Small creatures, altar, baskets                             | Repaint  | Small, and last                                                                                                         |
| Buds, fruits and marks                                      | Keep     | Signs more than pictures, and clear as they are                                                                         |
| `wind-market`                                               | Drop     | The game no longer uses it                                                                                              |

## Order

1. **The four basic units at level 1** (done). They settle the shared bodies, and are on screen the most.
2. **The land** (done). Units and ground have to be judged together.
3. **The effects of hits** (done), in the same ink.
4. **Levels 2 and 3 of the four units,** with their gifts.
5. **Champions,** then the Stormcaller, the other special units, and the effects of powers and gifts.
6. **Lodges, castles and sites.**
7. **The Spirit Tree, gatherers, other buildings and small things.**

Each step ends with a look at a real match.

## How it is made

`src/render/drawings/ink`. `set.ts` lists what exists. `body.ts` has the parts that all characters share, `kit.ts` the materials, `motion.ts` the skeleton and hanging things, and `record.ts` plays a movement and keeps its pictures.

After changing a drawing, open `/ancient-war/mockups/beast3/extents.html` and copy its numbers into `extents.ts`. Add `?show=4` to see every fourth picture. `poses.html` in the same folder shows chosen moments large, such as `?only=tide-spear/1&at=idle:0,attack:0.5`.

The land is in `land.ts`, `wild.ts` (trees, stones, bones) and `village.ts`. `/ancient-war/mockups/beast3/land.html` shows it alone, and `evening` in `land.ts` is the time of day.

The pieces of battle effects are in `sparks.ts`. Each replaces the one of the same name in `drawings/sparks.ts`, so how effects move stays the same in every style. `/ancient-war/mockups/beast3/effects.html` shows old and new side by side.

## What it costs

One unit at one level, measured on the owner's computer:

|                    | Beast Cloaks 2 | Beast Cloaks 3             |
| ------------------ | -------------- | -------------------------- |
| Pictures           | 68             | 82                         |
| Painting           | 0.2 s          | 1 s                        |
| Memory             | 5.8 MB         | 15 MB                      |
| As a packed `webp` | 0.4 MB         | about 1.1 MB (68 pictures) |

The other three units are similar: about 1 to 1.3 s and 12 to 20 MB each.

**Drawing during a match costs the same,** because both are finished pictures by then. Loading and memory are what has to improve before this can be for everyone.

Two sessions can work at once if each keeps to its part. **The art** only changes `drawings/ink`, `mockups/beast3` and this page. **The pipeline** only changes `bake.ts`, `fileArt.ts` and the build. Between them stands `DrawnStyle`: the art promises movements that paint the same picture for the same phase, without a clock or chance, and the pipeline may paint them whenever and wherever it likes.
