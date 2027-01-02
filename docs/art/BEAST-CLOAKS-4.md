# Beast Cloaks 4

A plan for a later phase of art: **the bright, simple look of Beast Cloaks 2, moving like Beast Cloaks 3.** It is a first draft, for the owner to change. Nothing is drawn yet, and everything except [what was decided](#what-was-decided) is **(proposed)**.

## What happened

On 1 January 2027, the owner and two playtesters compared Beast Cloaks 2 with [Beast Cloaks 3](BEAST-CLOAKS-3.md), in the same moments of the same match.

- **Everyone preferred Beast Cloaks 2.** Version 3 lost some of its bright, fun charm. They missed the softer shapes, and colours that pop.
- **Its simplicity is part of the charm:** blocky, soft shapes with little detail.
- **The new layout was well received.** One comment: with the style of version 2, it would be perfect.
- **Some details of version 3 were liked:** the beak of the bird, the weapons, and some pieces of costume and armour.
- **Buildings were better when they were larger.**

What bothered the owner about version 2 was never its look, but that **some movements felt bare, like a prototype.** They want flashier and more polished ones.

## What was decided

- **Beast Cloaks 2 stays the style of the game until Beast Cloaks 4 is released,** and [anything new is drawn in it](ART.md#which-style-to-use), such as the creatures of the ritual circle.
- **Beast Cloaks 3 is archived.**
- **Bright daylight, on an island with beaches, with an invented tribe.**
- **The clash takes place in the same setting as the match.** By day, it is day there too.
- **Buildings become a bit larger again.**
- **No large rework of art now.** This document is for later.
- The owner likes the idea of several maps, such as day and night. Day comes first.

## What we learned

**Too much changed at once.** "More detail" became a new light, new colours, new proportions and new movement, all in one style. So the good parts were hard to see, and had to be judged together with the rest.

| What         | Beast Cloaks 2                         | Beast Cloaks 3                                     | Beast Cloaks 4                                  |
| ------------ | -------------------------------------- | -------------------------------------------------- | ----------------------------------------------- |
| **Light**    | Day. Everyone stands out from the land | Night. Bodies and land are both dark               | As in 2                                         |
| **Colour**   | One clear colour for each unit         | Several colours and deep shadows on every body     | As in 2                                         |
| **Shapes**   | Big heads, few and soft shapes         | Slimmer, with many thin lines                      | As in 2                                         |
| **Surfaces** | Flat, a soft shade, a few stitches     | Brush strokes, feathers and scales everywhere      | As in 2, with [one rich part](#3-one-rich-part) |
| **Movement** | Simple, a little stiff                 | Feet stay planted, cloth swings, blows have weight | As in 3                                         |

What to repeat from version 3: short rounds with feedback, one skeleton for everyone, and a list that the owner approved first.

What to do differently: **show two units in a real fight to playtesters before drawing everything.** Version 3 looked great large and alone, and was only compared in fights, by others, when it was finished.

## The five rules

They decide whenever polish and charm pull in different directions.

### 1. Shape and colour first

**You recognise every unit by its black outline and one colour,** at the size it has on the road. This is the old rule of [ART.md](ART.md), and it stays the first one. Big heads, short bodies, round corners.

### 2. Polish means movement, not lines

If something feels unfinished, first improve how it moves. Only then add to the drawing.

### 3. One rich part

**Each unit has one part with fine detail,** and the rest stays calm. It is the part that players look at, or the one that hits.

| Unit             | Its rich part                                    |
| ---------------- | ------------------------------------------------ |
| **Wind Slinger** | The long beak, with the crest that lies flat     |
| **Ember Dancer** | The two torches                                  |
| **Tide Spear**   | The spear, and the horn that it copies           |
| **Stone Bearer** | The wide horns, and fists of rock                |
| **Champion**     | The skull with its jaw. Outline and mane as in 2 |

If a second part needs detail, something else has to become simpler.

### 4. Large moments come from the body

The [fights were just made calmer](../experiments/SEEING-THE-FIGHT.md), and that stays. So a flashier attack gets a bigger pose, a longer swing or a harder stop, not more sparks around it.

### 5. The land is a stage

Land, trees and huts are softer and paler than anyone who walks there. Nothing on them is as bright as a unit, a building or an element.

## Better movement

This is the heart of version 4. **Every important movement has four parts:**

1. **Getting ready:** a short movement the other way. The unit leans back before it strikes.
2. **The action:** fast, along a curve, and stretched for a picture or two.
3. **The stop:** a tiny pause when it hits. Everyone feels the weight.
4. **Coming to rest:** hides, hair and weapons arrive late and swing out.

**Attacks in version 2 already have 1 and 2, and cloth follows a little late.** What they most probably lack is a real stop, a curve, and weight in the whole body: each blow goes in a straight line from one pose to the next. The soft, blocky shapes help here, because they can squash and stretch more than a detailed body.

**Where it is worth the most,** in this order:

| What                       | Today                                                                                      | Wanted                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| **Attacks**                | A swing back, a blow and a follow-through, all from a few poses                            | All four parts. Each unit in its own way: a whirl, a throw, a slam, a thrust |
| **Walking**                | All four basic units and the champion share one walk, and only hold their arms differently | A walk that says who it is: dancing, gliding, stomping, stalking             |
| **Joining the fight**      | Units of a lodge simply start walking at the castle. Nothing shows which lodge sent them   | The lodge jumps when it sends someone, and they leap onto the road           |
| **Building something new** | The finished building is suddenly there. Only new levels have a show of their own          | It drops or grows into place, and the ground answers                         |
| **Falling**                | Each has its own way                                                                       | Keep it, with a better first moment                                          |
| **Standing**               | Breathing                                                                                  | Now and then something small: a look around, a turn of the weapon            |

The owner should name the three movements that feel most like a prototype. Those come first.

**The skeleton of version 3 can do this already.** `motion.ts` and `record.ts` in `drawings/ink` know joints, planted feet, hands that hold on, and hanging cloth, but nothing about ink. Bodies of version 2 need to be cut into the same parts, with their own proportions.

## What to take from version 3

| Take                                                                         | Leave                                                |
| ---------------------------------------------------------------------------- | ---------------------------------------------------- |
| The skeleton, and cloth that swings                                          | Black ink, dry brush strokes, lines inside shapes    |
| The beak and crest of the Wind Slinger, the weapons, single pieces of armour | Scales, feathers and bands over a whole body         |
| Infusions as rising power in the colour of the gift                          | A second strong colour on a unit without a gift      |
| The same body size at every level, while headwear and weapons grow           | Large waves and flames that hide others              |
| Heads instead of whole bodies on cards and buttons                           | Cards as dark as night                               |
| Bare skin, wrapped cloth, shells and flowers on gatherers                    | Anything that looks dressed for winter               |
| Low, round huts                                                              | Pointed tents, which look like those of real peoples |

**To be decided with the owner:** the Stormcaller as a flying fox, which they loved, and the red moon of the clash, which only fits a night map.

## The island by day

- **Plateau:** pale, warm sand on top of a cliff, with grass hanging over the edge.
- **Behind it:** turquoise sea, a light sky with large soft clouds, and far islands. Paler than the units in front of it.
- **Village:** soft green, with paths of sand. **Palms and broad leaves instead of firs,** a small beach along the river, boats, shells and driftwood.
- **Shade is blue or violet,** never grey or black.
- **Danger of sand:** Stone Bearers, torches and bone are warm and light too. Test all units on it before finishing the picture.
- It is an invented island. Take mood from island stories, not patterns or buildings from real peoples.

### Several maps, later

- **A map is a picture of the land and a picture for the clash.** Units and buildings stay exactly the same, in full colour. So another map needs two pictures and not another set of art.
- **A night map must be a bright night:** blue and violet, but clearly lighter than in version 3, so that the same units stand out.
- It could be chosen before a match, or by chance. It never changes the rules.

## Larger buildings

Lodges are shown at 78% of their picture since the new layout, and at 100% before.

- **Goal: about 90 to 95%.** Plots are only 101 pixels apart, so at 100% neighbours would touch.
- **They can grow upwards more than sideways.** Watch the signs above them, which are already half hidden behind the edge of the cliff, and the crown of the tree below the plots.
- **If that isn't enough:** every second plot stands a little lower, so that neighbours overlap less. Moving plots apart is the last choice, because each stands below the part of the road that it affects.

## Steps

Each one ends with the owner, and the second also with playtesters. **Don't start the next one before.**

1. **The island by day, and larger buildings.** One picture of the land and a few numbers, in the style of version 2. It is small and doesn't depend on the rest, so it can come before this phase.
2. **The test.** Wind Slinger and Ember Dancer, in a crowded fight on the new land, in three amounts:
   - **A:** today's drawing with new movement
   - **B:** the same, with one rich part
   - **C:** the same, with more detail

   Show them next to today's version without saying which is which. Ask which one is the most fun to look at, and who is winning.

3. **The four basic units at every level,** in the amount that won.
4. **Lodges and buying:** how they react when they send a unit, when they are built, and when an infusion begins.
5. **Champions and the clash by day.**
6. **Special units, the beast and everything newer.** Only what still looks out of place.

**Improve, don't replace.** Each step starts from the drawing of version 2. If the new one isn't clearly better in a fight, the old one stays.

## How to ask for changes

Words that turned out to be clear, for the owner and for whoever draws:

| Instead of      | Better                                                                     |
| --------------- | -------------------------------------------------------------------------- |
| "More detail"   | Which part, and how far away you still want to see it                      |
| "Flashier"      | Which moment, and whether the body or the effect should be bigger          |
| "More polished" | What looks unfinished: the start, the hit, the stop, or the swing after it |
| "Better"        | What has to stay exactly as it is                                          |

Whoever draws says back in one sentence **what will change and what will stay,** before starting.

## What happens to version 3

- **It is archived:** it stays in testing mode as it is, and gets no new drawings. Things it lacks are taken from version 2.
- **Don't paint it ahead** in the build.
- **Once its useful parts have moved,** ask the owner whether it can go. It makes changes to shared code slower.

## Questions for the owner

1. Which three movements feel most like a prototype?
2. Is there a building or unit of version 2 that you would not want to change at all?
3. Should the Stormcaller become a flying fox in the bright style too?
