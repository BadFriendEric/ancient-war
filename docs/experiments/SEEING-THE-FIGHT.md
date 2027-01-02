# Seeing the fight

Late fights are hard to read. **The new layout and the deep road are built, and the owner likes them after a first match:** the battle is on a plateau, and all eight plots stand in one row below its cliff. Their rules are in [DESIGN.md](../DESIGN.md#screen). What is marked **(proposed)** isn't agreed.

## Order of work

1. **Land and places** (built): the plateau, the row of plots, and new places and sizes for everything else.
2. **The deep road** (built): a row for every unit, and one sign with a number above each group.
3. **Calmer fights:** fewer effects and numbers, and a clear way to tell the two sides apart. Gifts colour the units, and the stones of Thick Hides cover much of them.
4. **[The ritual circle](RITUAL.md).**

Play after 1 and 2, before 3 starts.

## The layout

The owner first chose a deep road, mockup 2 of the four [below](#the-four-mockups). A second round put that road on a plateau under the moon, with your village below the cliff. It had two versions, and **the owner chose A** on 1 January 2027. Its pictures, numbers and a moving version are on the local branch `feature/plateau`, in `mockups/plateau`.

**Play it in Beast Cloaks 3** to see the cliff: add `?art=beast-cloaks-3` to the address, or choose it in testing mode. Older styles show the same places on flat land.

**After first playing it,** the owner liked it overall and wanted the fight higher up, with more room for the village. So everything above the cliff moved up by 48 pixels. The bar for the battle became a line on the edge of the cliff, and the elements moved below it, to the right.

**Agreed:**

- **All eight plots stand in one row at the foot of the cliff,** each below the part of the road that it affects.
- **Three of them are across the river.**
- **Levels usually keep about the same body size,** and mostly headwear and decoration grow. This is a guideline, not a rule: a unit may be larger where that suits it, such as an extra big earth unit at level 3.

**It changed two rules,** both in `src/sim/data/plots.ts`:

- **Where plots are along the road,** in percent from your castle: 2, 12, 22, 32, 42, 59, 69 and 79. They were at 6.5, 9, 19.5, 30, 43, 47, 69.5 and 70.
- **Neighbours:** one row of eight instead of rows of five and three, so there are seven pairs of neighbours instead of six.

**Balance barely changes.** The balance report with today's places and with the new ones, each with 1,600 matches between all strategies:

|                                 | Before | New places |
| ------------------------------- | ------ | ---------- |
| Median length                   | 440 s  | 432 s      |
| Longer than 7 minutes           | 59.9%  | 56.8%      |
| Rusher against economist        | 65.8%  | 68.5%      |
| Rusher against adapter          | 50.5%  | 54.0%      |
| Long Arms, if only one has them | 30.6%  | 28.6%      |

Attacking may have become slightly stronger, but the differences are small enough to be partly chance. The opponents weren't taught to use the new places. The largest changes are in which infusion works best in a defensive village with a Healing Pool, so look at those again in the next round of balance.

**Still to improve (proposed):**

- **The first plot wastes half of its reach,** because it is nearly below the castle.
- **Roots of the Long Arms cover the cliff,** and large crowds are still dense.
- **Large windows look soft.** The game always draws 1280 by 720 pixels and is then enlarged. It did so before, too.

The next few sprints are for the desktop browser, so judge the layout at 1280 by 720 and 1920 by 1080. Text and tap areas keep the sizes in `CLAUDE.md`.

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

The owner chose this mockup as a whole. All but the last two points are built. Their single numbers are first guesses **(proposed)**.

- **The road is 126 pixels deep** instead of 76, and straight. The mockup had 150.
- **Everyone has a row of their own.** There are five rows. Each unit stays as close as possible to where it really fights, and takes the row with the most room. Neighbours in different rows stand half a step apart. Units keep their row unless another one brings them at least 30 pixels closer to their real place. In six automated matches, they changed it about every 18 seconds.
- **Rows are only for the eye.** The rules still know nothing but how far along the road someone is. So balance doesn't change, and nobody should think that rows are lanes to choose from.
- **Levels usually keep about the same body size,** and show in the headwear and decoration. Exceptions are fine. Special units are 14% smaller than before.
- **Giants of the Walking Mountain** are 1.3 times as large as others instead of 1.5. Beasts and champions keep their size.
- **The village makes room:** lodges at 78%, sites at 88%, castles at 90%, and the tree at 86%. Gatherers are 18% larger.
- **The "Effects" button is now in the pause screen,** because the enemy's tree needs its place.
- **"Frenzy" stands below each castle** instead of above the fight.
- **Fewer effects (next step):** no flames, stones or wind lines from buds on every unit, and small drums without fire.
- **Fewer numbers (next step):** only the largest hits, at most four at once, and about half as tall.

## Not solved yet

- **How to show whose unit it is.** The mockup draws a pale outline around yours and a dark red one around the enemy's. The pale one works, but the red one is lost on units of fire. Banners or coloured cloth are the alternatives. Cloaks can't change colour, because they show the element.
- **Effects still cover 42% in the fight of 17 against 17,** down from 49%. A giant strikes at that moment.
- **Buds need to show.** A smaller tree hides some of them behind its leaves. That is a mistake of the mockup.

## Ideas that are left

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

- **Beast Cloaks 3 should aim for about the same body size on every level,** with exceptions where they suit a unit. The mockup gets there by drawing ordinary units at level 2 about 6% smaller, and at level 3 about 10%. Painting them that way is better than shrinking them.
- **Seeing the fight must work in every art set.** The mockups only used Beast Cloaks 2.
- **The [new picture of the tree](TREE-MENU.md)** covers everything from 376 pixels down, and so the lower half of the plots.

## Notes for building it

- **Places** are in `map.ts`: the road, plots, sites, castles and meadow. Paths and furniture in `villagePlan.ts` have to follow.
- **Rows** are in `rows.ts`, which has no Phaser and has tests.
- **Outlines need to be part of the pictures.** The mockup draws every unit five times, which is too slow for a phone.
- **Popups, hints and the placing of Commands** were checked on the new layout. Units stand a little beside their real place to have room, so a Command can miss someone who seems to be at its edge. The number above it is right.
- Afterwards, describe the result in `DESIGN.md`, `ART.md` and `PATCH_NOTES.md`.

## Mockups and tools

They are on the local branch `mockups/seeing-the-fight`, in the folder `sight`. Its `README.md` says how to compare the pictures, see the mockups move, take new pictures and measure them. It is throwaway code, so never merge it.
