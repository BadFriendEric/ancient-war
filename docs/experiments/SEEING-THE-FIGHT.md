# Seeing the fight

Late fights are hard to read. **The direction is chosen: a deep road,** mockup 2 of four. **Nothing is built yet, and it waits for a future sprint.** What is marked **(proposed)** isn't agreed.

## Before building: brainstorm again

**Don't start building from this document alone.** When this is picked up, first hold a brainstorm with the owner about what else could make the fight easier to read. The owner wants to explore more options, and new art may change how all of this feels.

1. **Take new pictures** of late fights, with the art and the rules of that day. [How to](#mockups-and-tools) is at the end.
2. **Check whether the problems below are still the problems,** and still in this order.
3. **Look for other changes,** starting with [the ideas that are left](#ideas-for-the-brainstorm).
4. **Mock up what looks promising** next to the deep road, also moving and at phone size.
5. **Then the owner decides** what gets built.

## The problem

Measured on 1 January 2027 in version 0.8, in 300 automated matches and eight late moments. Real players may fight differently.

- **The road is full.** After minute 6, there are typically 17 units on it, counting both players. In the busiest 10% of moments there are 30 or more, and at most 56.
- **Level 3 is huge.** A level 1 unit is about 100 pixels tall. Level 3 is 155 to 195 tall and about twice as wide, but stands just as close to its neighbours.

What makes fights hard to read, most important first:

1. **Units cover each other.** In crowded fights, other units hide 60 to 83% of a typical unit.
2. **Much of a level 3 unit is decoration:** waves, flames, rocks and horns. In the drawings, the body itself grows only 18 to 26% from level 1 to 3.
3. **Effects cover the rest.** They change 23 to 51% of what is still visible of the units.
4. **It's hard to tell whose unit it is.** Most look the same for both players, and the ring at their feet is usually hidden.
5. **Signs lose their unit.** They line up above and below the road, over lodges and the tree.
6. **Units aren't always drawn where they fight.** Groups queue up behind each other, so the group furthest out of place is typically drawn 110 pixels too far back.
7. **Quiet things take much space,** while the fight is squeezed into a band.

## The four mockups

All four have less decoration on level 3, slightly smaller units at levels 2 and 3, fewer effects and numbers, an outline for each side, and one sign with a number above each kind of unit.

| Mockup              | What is different                                                                           | Verdict                                                 |
| ------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **1. Trimmed**      | Every place stays                                                                           | Helps, but crowds are still one solid band              |
| **2. Deep road**    | A road twice as deep, with rows. Lodges, sites, castles and tree shrink, and gatherers grow | **Chosen by the owner as the best**                     |
| **3. Small groups** | At most three figures for each group, and a number                                          | Helps too, but an army of 17 no longer looks like 17    |
| **4. Both**         | 2 and 3 together                                                                            | Adds little to 2. Small groups stay an option for later |

How much of a typical unit isn't hidden by other units:

| Moment        | Today | 1   | 2   | 3   | 4   |
| ------------- | ----- | --- | --- | --- | --- |
| 8 against 8   | 33%   | 56% | 71% | 78% | 80% |
| 17 against 17 | 18%   | 31% | 43% | 58% | 51% |
| 17 against 22 | 28%   | 44% | 55% | 70% | 66% |

Mockups 3 and 4 score higher partly because they leave figures out.

**Today,** 17 against 22:

![Today](seeing-the-fight/today.webp)

**The deep road,** the same moment:

![The deep road](seeing-the-fight/deep-road.webp)

**The deep road with small groups:**

![The deep road with small groups](seeing-the-fight/both.webp)

## The deep road

The owner chose this mockup as a whole. Its single numbers are first guesses **(proposed)**.

- **The road is 150 pixels deep** instead of 76, and bends less.
- **Everyone has a row of their own.** There are five rows. Each unit stays as close as possible to where it really fights, and takes the row with the most room. Neighbours in different rows stand half a step apart.
- **Rows are only for the eye.** The rules still know nothing but how far along the road someone is. So balance doesn't change, and nobody should think that rows are lanes to choose from.
- **Level 3 keeps about 60% of its decoration.** Ordinary units at level 2 are 12% smaller, and at level 3 18%. Special units are 14% smaller. Level still shows in the headwear and the outline.
- **Giants of the Walking Mountain** are 1.3 times as large as others instead of 1.5. Beasts and champions keep their size.
- **The village makes room:** lodges, sites and the champion's house at 80%, castles at 90%, and the tree at about 78%. Gatherers are 18% larger. Areas to tap should keep their size.
- **Fewer effects:** no flames, stones or wind lines from buds on every unit, small drums without fire, and "Frenzy" beside the castle instead of above the fight.
- **Fewer numbers:** only the largest hits, at most four at once, and about half as tall.
- **The "Effects" button moves into the pause screen (proposed).** The mockup only leaves it out.

## Not solved yet

- **How to show whose unit it is.** The mockup draws a pale outline around yours and a dark red one around the enemy's. The pale one works, but the red one is lost on units of fire. Banners or coloured cloth are the alternatives. Cloaks can't change colour, because they show the element.
- **Level 3 used to show its large shapes everywhere on the road, by the owner's choice,** as [ART.md](../art/ART.md) says. Smaller decoration changes that. Confirm it, and then change `ART.md` too.
- **Signs above units look like those of lodges,** and both meet near the upper row.
- **Effects still cover 42% in the fight of 17 against 17,** down from 49%. A giant strikes at that moment.
- **Buds need to show.** A smaller tree hides some of them behind its leaves. That is a mistake of the mockup.
- **Movement.** Units must not jump between rows when someone falls or joins. Only still pictures were measured so far.

## Ideas for the brainstorm

All **(proposed)**:

- **Small groups on the deep road,** perhaps only above a certain number of units.
- **Calmer land and less colourful fallen units,** so that the living stand out. _Swords & Soldiers II_ does this.
- **Effects by importance:** one large effect at a time, and the small ones fade while it lasts.
- **Settings for effects and numbers** with more steps than full and calm. This helps some players, but must not replace a good default.
- **A limit on units.** Not now, because it changes balance, and even typical fights are hard to read.

Set aside: a road that scrolls. The whole screen is one place, and scrolling adds work.

### What other games do

The owner collected how ten similar games handle crowds. Most of it comes from a few store pictures for each game, so treat it as ideas, not proof.

- _Stick War: Saga_ is the closest. Its ground fills about half the screen, and crowds stand in staggered rows. That is where the deep road comes from.
- Upgrades often show as a small sign or other equipment, not as a much larger body.
- The side often shows on the body or clothing, rarely only at the feet.
- No game was found that merges units into a numbered group during combat.

## Art and other work

- **Beast Cloaks 3 needs to know this early.** The size of level 3 decides how its units are painted, so settle it before the whole set is done. If it is finished first, take its real sizes as the starting point.
- **Seeing the fight must work in every art set.** The mockups only used Beast Cloaks 2.
- **The [new picture of the tree](TREE-MENU.md)** covers everything from 376 pixels down. In the mockup, the deep road ends at about the same height, so it can't get any deeper without moving one of them.

## Notes for building it

- **Places** are in `map.ts`: the road, plots, sites, castles and meadow. Paths and furniture in `villagePlan.ts` have to follow.
- **Rows** belong in a file without Phaser, with tests, beside `stacks.ts`. Keep each unit in its row for as long as it lives, if there is room.
- **Outlines need to be part of the pictures.** The mockup draws every unit five times, which is too slow for a phone.
- **Check** that popups, hints, the reach of buildings and the placing of Commands fit the deeper road.
- Afterwards, describe the result in `DESIGN.md`, `ART.md` and `PATCH_NOTES.md`.

## Mockups and tools

They are on the local branch `mockups/seeing-the-fight`, in the folder `sight`. Its `README.md` says how to compare the pictures, see the mockups move, take new pictures and measure them. It is throwaway code, so never merge it.
