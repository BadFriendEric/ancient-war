# Experiment: buildings that don't send out units

Defensive and useful buildings beside the lodges, with a new menu for building. The branch is `feature/new-buildings`. Build it after the owner has played the new powers (`POWERS.md` on `feature/ascension-powers`), because both change what elements are worth.

Items marked **(proposed)** are suggestions that haven't been agreed. All numbers are first guesses.

## Why

The owner's playtests showed that:

- Every building does the same: it sends out units. There should be buildings for defence and for the economy.
- You choose between eight places on the map, but the choice doesn't matter.

Until now, the plots waited for a clear direction. This is one: **lodges can still stand anywhere, but the new buildings care where they are.** So the plots stay equal, and position becomes a real choice without a new rule for lodges.

## What is agreed

- Some buildings don't send out units, but defend or help the economy.
- A new menu for building, with tabs for units, defence and economy.

Everything below is **(proposed)**.

## Two new kinds

| Kind        | Helps                                | Where to build it                            |
| ----------- | ------------------------------------ | -------------------------------------------- |
| **Defence** | On the stretch of road beside it     | Where you expect the fight                   |
| **Village** | The whole village, or its neighbours | Between your best lodges, or on a spare plot |

Each costs a plot, and that is the main price: **every one of them is a lodge you don't have.**

## The first four

One for each element, so none becomes the obvious one to gather. Each costs **100 of its element**, like a lodge.

| Element   | Building         | Kind    | Effect                                                                                          |
| --------- | ---------------- | ------- | ----------------------------------------------------------------------------------------------- |
| **Fire**  | **Watchfire**    | Defence | Throws fire at the closest enemy nearby: 5% of its full health each second. Double against Air  |
| **Water** | **Healing Pool** | Defence | Your units nearby heal 2% of their full health each second                                      |
| **Earth** | **War Drums**    | Village | Neighbouring lodges send out units 25% faster                                                   |
| **Air**   | **Wind Market**  | Village | Every 10 seconds, turns 15 of the element you have most of into 12 of the one you have least of |

- **They keep up by themselves.** Their effects are shares, not fixed amounts, so they are worth as much against level 3 units as against level 1. They need no levels.
- You can have **one of each** at a time. This prevents a wall of towers.
- They can't be destroyed, like all buildings. Selling returns half.
- An evolved gatherer can fortify them, which makes the effect 50% stronger.
- Champions only take a fifth of the damage of a Watchfire, because they have so much health.

### Defence: near the road

- "Nearby" is 8% of the road in both directions.
- The plots stand at about **12%, 26%, 41% and 69%** of the way to the enemy, two at each distance.
- **On your half, a defence always works.** This helps whoever is pushed back.
- **Across the river, it only works while one of your units is further forward.** There it helps you attack, but only as long as you hold the ground.
- A defence never hurts a castle.

So the same Watchfire is a different choice on each plot: safe at home, useful in the middle, or bold across the river.

### Village: neighbours

- Neighbours are the plots next to each other in the same row, above or below the road.
- War Drums between two level 3 lodges help far more than beside a single new one. Their value grows with your village.
- Early on, a lodge is better. That is on purpose: these are buildings to grow into.
- Wind Market works anywhere, so it suits a plot you don't need for anything else. It suits specialists, who need all four elements to call a gatherer.

## The new menu

Tapping an empty plot opens three tabs:

| Tab         | Shows                                                    |
| ----------- | -------------------------------------------------------- |
| **Units**   | The four lodges, and the Stormcaller once it is unlocked |
| **Defence** | Watchfire and Healing Pool                               |
| **Village** | War Drums and Wind Market                                |

- It opens on Units, or on the tab you used last.
- Each card shows the element, the price, a picture and one short sentence.
- **You see what the plot means before you pay.** For a defence, its reach lights up on the road. For War Drums, the neighbours light up.
- A building you already have is shown, but can't be chosen.
- Tabs are at least 88 game pixels high, like every other button.

## What the enemy sees

- They see a defence by its effect: the reach on the road is marked, in its element and with your sign.
- They don't see Village buildings, just as they don't see your lodges.

## How it fits the rest

- **Element wheel:** Watchfire is a slow but lasting answer to Air. It doesn't replace the right units.
- **Commands:** a Command is a short, strong moment where you choose. A defence is weaker, but always there.
- **Devotion** strengthens units and lodges of an element, not these buildings. Your element still comes from what you gather.
- **Reforge** and **Beyond the Limit** only work on lodges.

## Notes for building it

- `Building.type` is a `UnitType` today, and much depends on that: levels, infusions, prices, art and the scripted opponents. Decide first how a building without units fits in, and keep that change separate.
- Prices go through `buildingStats`, so the discount from Earth applies here too.
- The position of each plot along the road belongs in `src/sim/data`, because the rules now need it. `map.ts` must agree with it, and a test should check that.
- Both players' plots are the same distance from their own castle, so the mirror test must hold.
- Resolve the damage and healing of both players together with everything else in a tick.
- `PlacePopup.ts` fits five cards in a row, which the tabs make enough again.
- Put every number in `src/sim/data` and in testing mode.
- Teach the scripted opponents to use them, or the balance report can't judge them.

## Risks

- **Stalemate.** Defences help the defender, and matches may drag on. If so, weaken them over the match or let them work only on your first plots.
- **Never worth a plot.** If a lodge is always better, nobody builds them. Then make them stronger, not cheaper, because the plot is the real price.
- **Always the same places.** If War Drums always go in the middle of a row, position is a puzzle with one answer.
- **Too much on the road.** Defences, Commands, tricks and level effects share the same space. A defence needs the calmest picture of them all.
- **Too many choices at once.** Test these four before adding more.

## What the test should answer

1. Do you think about where to build now?
2. Is there a moment when you choose one of these over a lodge, and are you glad you did?
3. Does a defence help you to survive, without only delaying the end?
4. Is the menu easier to use than today's?
5. Do you still understand what is happening on the road?

For the balance report: how often each building and each plot is used, the win rate of a player with one against a player with only lodges, how long matches last, and how often the player who is behind still wins.

## If it works

The other half: one building of the missing kind for each element.

| Element   | Building         | Kind    | Idea                                    |
| --------- | ---------------- | ------- | --------------------------------------- |
| **Fire**  | **Forge**        | Village | Levels of neighbouring lodges cost less |
| **Water** | **Moon Well**    | Village | Your gatherers learn faster             |
| **Earth** | **Stone Ward**   | Defence | Your units nearby take less damage      |
| **Air**   | **Wind Banners** | Defence | Enemies nearby walk more slowly         |

Later:

- Levels, or a choice between two improvements.
- Defences that can be overrun or destroyed.
- A lookout that shows some of the enemy's village.
- Plots with an element of their own.
