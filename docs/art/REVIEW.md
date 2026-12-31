# Review: Moonlit ink

A second set of art for the whole game, made with Blender. It keeps today's art, and you can switch between both.

![A battle in the game with the new set](review/game.webp)

## Look at it

Run `npm run dev`, then open:

- **Play with it:** <http://localhost:5173/ancient-war/?art=moonlit-ink>, or choose it in testing mode under "Art style"
- **Compare:** <http://localhost:5173/ancient-war/mockups/art-set.html> has the four styles for one fighter, and everything old and new side by side. You can change level, movement, size, ground, speed and direction

## The four styles

All four use the same model and movements, for the Ember Dancer at every level: standing, walking and attacking.

![Today's art and the four styles](review/styles.webp)

| Style                        | Idea                                                                      | Judgement                                                                               |
| ---------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **Moonlit ink,** chosen      | Clean anime colour in the light, ink in the shadows, a burning edge       | Easiest to read when small, and closest to the mix of dark ink and anime that you liked |
| Brush and gold               | An ink painting: paper colours, one strong colour, dry strokes, leaf gold | Beautiful when large. Small, the strokes disappear and pale skin and cloth look alike   |
| Neon underworld              | Heavy comic blacks, flat violet steps, a hot and a cold light             | The strongest mood. Its blacks swallow arms and legs on a dark ground                   |
| Printed comic, the wild card | Few inks, dots, colours beside their lines, a white border                | The most different, and very clear. The white borders fight with the effects in a crowd |

What inspired them:

- **Hades** and Mike Mignola's blacks: large shadows without detail ([an article on its art](https://www.pointnthink.fr/en/the-art-of-hades-en/), [another on its look](https://criticalvideogamestudies.com/the-aesthetics-of-hades/))
- **Guilty Gear Xrd:** clear poses matter more than smooth motion, and simple shadows on faces ([slides from its makers](https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf))
- **Okami** and ink painting ([a study of its rendering](https://publications.scss.tcd.ie/theses/diss/2020/TCD-SCSS-DISSERTATION-2020-056.pdf))
- **Persona 5** and Spider-Verse: print and bold blacks ([on Persona 5](https://www.cookandbecker.com/en/article/137/persona-5-s-bombastic-art-direction.html), [a study of the comic look in 3D](https://videocue.io/looks/spider-verse-comic-3d))
- **Dead Cells:** 3D models turned into small pictures ([how it works](https://pixor.art/learn/dead-cells-3d-pipeline/))

## The whole set

All folders in [ART-SETS.md](ART-SETS.md) are filled, with every level and movement. Today's art is on the left.

![Units](review/units.webp)

![Buildings and sites](review/places.webp)

- **You can still tell units apart by their headwear:** wolf, bird, bull, horned whale, crane and stag.
- **New weapons:** the Ember Dancer has one great curved blade, the Wind Slinger two bladed rings, the Tide Spear a trident, the champion a glaive, and the Stormcaller a ring-shaped staff.
- **The champions** share a body. Blue and smooth paint is yours, red and jagged is the enemy's.

## Sizes

| What                                  | Amount                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------- |
| Pictures                              | 1,706 and the land                                                      |
| On disk                               | 35 MB, and 17 MB more for the preview page                              |
| Largest picture                       | 506 x 430 pixels, the Ember Dancer at level 3                           |
| The land                              | 1920 x 1080 pixels, 0.26 MB                                             |
| Files compared to the game            | 2 pixels for each game pixel. The game uses 1.5                         |
| Per movement                          | 24 for standing, 16 to 18 walking, 20 to 28 attacking, 16 for buildings |
| Memory of the 12 kinds of basic units | About 200 MB if a match shows all of them, against about 72 MB today    |
| Memory of everything                  | About 360 MB, calculated from the sizes                                 |

**Speed:** the same battle with 16 units and level 3 lodges ran at 144 frames per second with both sets, which is the limit of your screen. The slowest 5% of frames took 7.3 ms with the new set and 7.2 ms with today's. It hasn't been tested on a phone.

## What changed in each round

| Round | What looked weak                                                                                                                        | What I changed                                                                                                  |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1     | Faces turned away, limbs and blades too thin, hair and coat one black mass                                                              | Heads turn to you and are larger. Thicker bodies and blades, richer shadows                                     |
| 2     | Limp hair, weak eyes, almost no movement while standing                                                                                 | Wind in the hair, glowing eyes, deeper breathing, a heavier wheel of fire                                       |
| 3     | Dark tridents and scarves, a weapon trail over the face, striped whirlwinds, a flat mountain                                            | Bright metal, scarves turned to the viewer, trails behind the head, smoother shapes, broken peaks with crystals |
| 4     | Every movement picture by picture: the ground broke before the fists landed, a cloak whipped over the face, faces were muddy when small | The ground breaks with the blow, a stiffer cloak, warm shadows on skin, eyes 18% larger                         |
| 5     | In the real game: castle towers off the screen, champions and gatherers too large, wheels of fire hiding everyone                       | Narrower castles, champions 11% and gatherers 13% smaller, and the wheel a quarter smaller                      |

## What is still weak

- **Memory** is the biggest problem for phones. Fewer pictures for standing (12 instead of 24) and tighter pictures would save the most.
- **Units are a little taller** than today's, so a crowd overlaps more, and the waves of level 3 Tide Spears still cover their neighbours.
- **The Tide Spear at level 1** is the darkest unit, and has the weakest silhouette.
- **Effects, icons, cards and the clash keep today's look.** The tricks fit well, but flames and splashes have no ink lines. Today's champions still appear in the clash.
- **Gatherers** hold the spade in front of their face for a moment while they work.
- **Bodies share their build.** Only the Stone Bearer and the champion have clearly different proportions.
- **Preview files count too:** every version of the pictures stays in git for good.

## Questions for you

1. Is Moonlit ink the right style, or should another one, or a mix, be used for the whole set?
2. Should fighters show their faces, as here, or stay mysterious under their skulls as today?
3. Are the taller units good, or should they be as small as today's?
4. Should effects, icons and the clash follow in this style next? Without them, the new set can't replace today's.
5. Which phone should it run on? That decides how much memory has to be saved.

## Making more

[art/README.md](../../art/README.md) explains the scripts. A new unit needs one file with its shapes, colours and poses. A new style for everything needs one function in `styles.py`.
