# Beast Cloaks 3

**Archived.** On 1 January 2027, the owner and two playtesters preferred Beast Cloaks 2. This style stays in testing mode, but gets no new drawings. Everything new is drawn in [Beast Cloaks 2](ART.md#which-style-to-use). The rest of this page describes the style as it was made. [BEAST-CLOAKS-4.md](BEAST-CLOAKS-4.md) says what we learned and what to keep from it.

The style: **Moonlit ink with more colour**. The owner chose it on 1 January 2027 from four styles and then three designs for the Ember Dancer. Only testing mode shows it. Everything it doesn't have comes from Beast Cloaks 2.

- **Try it:** choose "Beast Cloaks 3 (unfinished)" in testing mode, or open `?art=beast-cloaks-3`.
- **See what is done:** `/ancient-war/mockups/beast3/overview.html` on the dev server.
- **See one kind of unit in a fight:** `/ancient-war/mockups/battle.html?art=beast-cloaks-3&level=1&only=melee#Skirmish`. Change the 3 to a 2 to compare.

## The look

The rules in [ART.md](ART.md) still count, except "No outlines". What is new:

- **Shadows of ink, colours that survive the night.** Each form goes from a rich colour into near black, with the strokes of a dry brush.
- **Light from two sides.** The moon draws a cool line around the back, and whatever burns lights the front.
- **Bone stays bright.** In the first try the skulls were grey, and a crowd became one dark clump. The skull is the lightest large shape of every unit.
- **An island at night.** The owner asked for the mood of the first mockups: deep navy, a huge moon over the sea, black palms with blue edges, and single bright blades of grass. Fire, bone and glowing eyes are the only warm things.
- **Each element has its own light.** Fire, water, wind and moss light the front of whoever carries them, and the eyes glow in the same way.
- **No fan of upright feathers around a head,** because that is the dress of real peoples. The crest of the Wind Slinger lies flat and points back, like that of a secretary bird.
- **The road is pale sand,** so that dark figures stand out from it. The ground around it is blue and teal. No outlines on it, and nothing glows.
- **Lodges are lanterns.** A light inside makes the hides glow, and the ribs are dark against it. Moonlight falls on the walls, and doors and fires light what is near them: `Night` in `stage.ts`.
- **A lodge wears the real headwear of its unit,** painted by the same code. It has no hood: the door is the face.
- **Huts are low domes over ribs.** The earlier ones looked like tipis, and we don't borrow from real peoples.
- **Only its own element.** Nothing on a building or unit may look like another element, because players would take it for an infusion. The owner had a waterfall on the mountain lodge replaced with gems for this reason.
- **Dressed for a warm island.** It is night, but never cold: bare skin, wrapped cloth, shells and leaves. The owner turned down gatherers with fur, long sleeves and a tail, because they looked dressed for winter.
- **Hidden faces.** Only eyes show. The owner didn't like visible faces.
- **A fantasy, but a somewhat realistic world.** Real animals, real materials, and weight in every step. Nothing alien.
- **Cloth, hair and fire follow the movement.** They swing and arrive late, because each movement is played for a while before its pictures are taken.

## What needs what

The owner approved this list and its order on 1 January 2027.

**Redesign** means a new body, pose and movement. **Repaint** means the idea stays, and the painting and movement are new.

| What                                                        | Needs | Why                                                                                                                                                                  |
| ----------------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ember Dancer, level 1                                       | Done  | A great hound with two torches                                                                                                                                       |
| Tide Spear, level 1                                         | Done  | A horn like the moon, scales and a red scarf. Both hands hold the spear                                                                                              |
| Wind Slinger, level 1                                       | Done  | A bird with a long beak and a swept-back crest. Its arms are wings                                                                                                   |
| Stone Bearer, level 1                                       | Done  | A giant under a bull's skull, with a standing stone on its back and fists of rock                                                                                    |
| Ember Dancer, levels 2 and 3                                | Done  | Level 2 burns along mane and cape. Level 3 is cracked black with a thin wheel of fire                                                                                |
| Gifts on the four units                                     | Done  | Power in red, blue, white or green that rises from the ground and through the body, and coals, a ring of water, wings of wind, or stones with roots                  |
| Tide Spear, 2 and 3                                         | Done  | Level 2: water runs off the cloak. Level 3: dark as the deep, below a slim wave                                                                                      |
| Wind Slinger, 2 and 3                                       | Done  | Level 2: wind streams from the feathers. Level 3: dark as a storm, inside thin rings of a whirlwind                                                                  |
| Stone Bearer, 2 and 3                                       | Done  | Level 2: gems grow out of its stone. Level 3: turned to rock, and carries a mountain                                                                                 |
| The clash                                                   | Done  | The champion up close with fire that smokes off its mane, a beach below a red moon, and painted pieces for the blow and all ten powers of the reveal                 |
| Stormcaller                                                 | Done  | The flying fox, on a small thundercloud. Its arms are wings of skin that open when it gathers lightning. Gold on violet, so that it never looks like a Wind Slinger  |
| Champions                                                   | Done  | Keeps the tall, fierce skull and the upright outline of version 2. The owner turned down a flatter head that sat low between the shoulders                           |
| Spirit Healer                                               | Done  | Ferns, leaf ears, and a robe that becomes water at the hem. A strip of cloth down the front shows whose it is                                                        |
| Hawk Rider                                                  | Done  | Every feather is drawn and ends in embers. The saddle, a scarf and a long strip of cloth show whose it is                                                            |
| Moss Ram                                                    | Done  | Curls of moss with embers between them, and stones on its back. It turns to stone when it falls                                                                      |
| Ash Hound                                                   | Done  | The same shape, as an animal with real legs, a fire behind its ribs, and a mane that burns. Ash grey, while the Ember Dancer is red                                  |
| The beast from the nest                                     | Done  | The silhouette of version 2 with real legs, plates and heat in its cracks. Its tribe shows in its eyes and on a cloth                                                |
| Lodges, level 1                                             | Done  | Each has its own outline: flames, a boat turned over, two sails, and a hill of stones                                                                                |
| Lodges, 2 and 3                                             | Done  | The lodge of level 1 after its element broke into it, and then a dark shell below a wheel of fire, a wave, a whirlwind or a mountain                                 |
| Special lodges                                              | Done  | A den in a mound of ash, a spring under a hill of leaves, an eyrie, a hill with the face of a ram, and a tent on a thundercloud                                      |
| Champion's lodge, plot, altar                               | Done  | The pelt of the beast, its antlers, and a banner for each element                                                                                                    |
| Castles                                                     | Done  | A hall behind the skull of something huge. You walk in between its jaws                                                                                              |
| Gathering sites                                             | Done  | The same four sleeping giants, with real stone, water and wind                                                                                                       |
| Gatherers                                                   | Done  | Small folk with round ears, bare arms and feet, a patterned hip cloth, shells and a flower. Their finds glow in a basket                                             |
| Spirit Tree, boughs and faces                               | Done  | Painted leaves, and a long skull like an elk. The tufts are where they were                                                                                          |
| Watchfire, pool, drums, nest, giant and the other buildings | Done  | The designs and the timing of version 2, repainted for the night                                                                                                     |
| The land: road, river, trees, huts                          | Done  | An island at night. It was painted as an evening first, but the owner missed the mood of the mockup                                                                  |
| Effects of hits: flames, spikes, whirlwinds                 | Done  | Ink behind, the colour of the element on it, and a hot heart                                                                                                         |
| Effects of powers and gifts: the herd, spirits, blazes      | Done  | The champion's skull as a giant spirit with a mane of the elements, a herd of burning elks, a storm cloud, the units' tricks, and everything around those with gifts |
| Small creatures, flags, baskets                             | Done  | Hares with leaves for ears, goats with moss, moths, herons and fish. Dull, because they only decorate                                                                |
| Buds, fruits and marks                                      | Keep  | Signs more than pictures, and clear as they are                                                                                                                      |
| `wind-market`                                               | Drop  | The game no longer uses it                                                                                                                                           |

## Order

On 1 January 2027, the owner suggested painting the buildings earlier, so that the night doesn't look out of place.

1. **The four basic units at level 1** (done). They settle the shared bodies, and are on screen the most.
2. **The land and the effects of hits** (done).
3. **Castles, lodges of level 1, the champion's lodge, sites and the Spirit Tree** (done), in the light of the same night.
4. **Lodges of level 2 and 3** (done). Special lodges moved to step 7, because they wear the headwear of units that aren't drawn yet.
5. **Gatherers, small creatures, flags and baskets** (done).
6. **Levels 2 and 3 of the four units,** with their gifts (done).
7. **Champions** and **the clash** (done), the Stormcaller and the other special units with their lodges (done), and the effects of powers and gifts (done).
8. **The beast from the nest and the other buildings** (done).

Each step ends with a look at a real match.

## How it is made

`src/render/drawings/ink`. `set.ts` lists what exists. `body.ts` has the parts that all characters share, `kit.ts` the materials, `motion.ts` the skeleton and hanging things, and `record.ts` plays a movement and keeps its pictures. The Ash Hound, the Moss Ram and the Great Hawk have joints of their own: they take the poses of version 2 and go through them without stopping (`beasts.ts`), and only tell `record.ts` where cloth and gifts hang.

After changing a drawing, open `/ancient-war/mockups/beast3/extents.html` and copy its numbers into `extents.ts`. Add `?show=4` to see every fourth picture. `poses.html` in the same folder shows chosen moments large, such as `?only=tide-spear/1&at=idle:0,attack:0.5`.

The land is in `land.ts`, `wild.ts` (trees, stones, bones) and `village.ts`. `/ancient-war/mockups/beast3/land.html` shows it alone, and `moonlight` in `land.ts` is the time of day.

Buildings share `home.ts`: hides, doors, bones, fires and the headwear. `castle.ts`, `lodges.ts`, `lodgeLevels.ts`, `places.ts`, `sites.ts` and `tree.ts` use it. `homes.html?only=castle/1,plot/1` and `tree.html?heights=0,1,2,4` in the folder of the mockups show them large.

What a unit wears as a gift is in `wearing.ts`, with the colour of the power that rises through whoever has it. Worn things alone were not clear enough. An outline in that colour was, but it looked as if the unit belonged to that element, and an infused unit keeps its own. So the owner chose the rising power. What units share at levels 2 and 3 is in `higher.ts`. `levels.html?unit=ember-dancer&levels=1,2,3&gifts=,wellspring` shows levels and gifts side by side.

Level 3 must still read in a crowd: keep its element thin and behind the unit, so that the bright skull stands out. Check it with `battle.html?art=beast-cloaks-3&level=3&only=melee#Skirmish`.

The levels of a unit keep about the same body size, and mostly headwear and weapons grow: `HEADWEAR` in `body.ts` says by how much. This is a guideline, not a rule. The Stone Bearer is the exception: its whole body is larger at level 3. Check such a unit in a crowd with `battle.html?art=beast-cloaks-3&level=3&only=armored#Crowded`, where its first mountain hid the horns of everyone behind it, so now it is smaller.

The champions are in `champion.ts`. Their lodge wears the same skull. See them fight with `battle.html?art=beast-cloaks-3&round=1#Duel`.

Gatherers are in `gatherer.ts`, creatures and flags in `creatures.ts`, and the offering in `baskets.ts`.

The pieces of battle effects are in `sparks.ts`. Each replaces the one of the same name in `drawings/sparks.ts`, so how effects move stays the same in every style. `/ancient-war/mockups/beast3/effects.html` shows old and new side by side, and `?only=beast` only those with that in their name. The herd, the great spirits, souls and the storm cloud are in `spirits.ts`, the units' tricks in `tricks.ts`, and the colours and strokes that all of them share in `tones.ts`. What surrounds those with gifts is in `giftEffects.ts`, with `giftEffects.html` to compare. Try the powers with the buttons of `battle.html`.

## Signs, cards and heads

Some things are not pictures of a folder, so `DrawnStyle` has an optional field for each. Styles without it look as before.

- `icons.ts`: the signs of the elements and of the building menu's tabs. They keep the outlines that everyone has learnt.
- `relics.ts`: the cards of an Ascension. The moving picture is painted ahead, and the card around it is drawn once. `relics.html` shows all cards, and `relics.html?signs` the signs beside the old ones.
- `portraits.ts`: heads for cards and for the champions on the bar at the top, where a whole body is too small. `portraits.html` shows them, and `eagle.ts`.
- `night`: the ruin of a castle goes dark, and the light under waiting gatherers is soft.

`screens.html` runs the real game in this style, to look at every screen. Add `?start` for the start screen.

## Later: level 3 of the special units

Ash Hounds, Hawk Riders, Moss Rams and Spirit Healers will get a level 3, each with a great trick. The plan is `docs/experiments/SPECIAL-TRICKS.md`. **Don't draw it yet,** but keep their drawings easy to extend: each of them is one function that takes its `Tribe`, so a level can become its second argument, as `dancer(level)` has it. The Hawk Rider will also need to carry an enemy in its claws, over `fly`: the place is where `hawkRider.ts` draws the near foot.

## The view from the side

The buildings without units are in `huts.ts` and `strangeHuts.ts`, what they share in `hutKit.ts`, and the beast in `nestBeast.ts`. The plot is always drawn below a building, so one that stands on open legs needs something between them. `moments.html` shows chosen moments of any movement in rows, such as `?list=beast/1:attack:0.1,0.4,0.6;watchfire/1:throw:0.3`. To see them in a match, add `&huts` or `&beasts` to `battle.html`, and wait about ten seconds until everything is painted.

The owner likes the mockup of a battle on a plateau above the village (`/ancient-war/mockups/beast3/plateau.html`) and chose its medium size. Another session builds it as an experiment beside today's view. That session owns the layout and the land of the new view. Units and buildings are drawn from the front or the side, so they suit both.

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
