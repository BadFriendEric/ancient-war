# Experiment: elements that beat each other

A version of the game to test on the branch `feature/element-wheel`. If it is fun, it replaces the unit counters and the recipes in [DESIGN.md](DESIGN.md). If not, we drop the branch.

Items marked **(proposed)** are suggestions that haven't been agreed. All numbers are first guesses.

## Why

- "Anti-armor beats armored" has to be learned. "Water beats Fire" doesn't.
- Elements are the theme, but today they only pay for things. Here they also decide fights.
- Today every recipe mixes two elements. If units have one element, that becomes confusing, so the way you pay changes too.

## The wheel

Each element beats one other and loses to one other:

**Water → Fire → Air → Earth → Water**

| Element   | Beats | Because                       | Loses to |
| --------- | ----- | ----------------------------- | -------- |
| **Water** | Fire  | Water puts out fire           | Earth    |
| **Fire**  | Air   | Fire devours air              | Water    |
| **Air**   | Earth | Wind wears stone away         | Fire     |
| **Earth** | Water | Earth dams and soaks up water | Air      |

- The owner suggested Water over Fire and Earth over Water, and both are kept. Together they allow only this one circle in which each element wins once and loses once.
- Fire and Earth are even, and so are Water and Air.
- Beating an element means double damage, as counters do today. There is no extra protection the other way round. **(proposed)**
- Champions and bases have no element.

## Units

Each unit has one element, which is its **type**. The four units already have different main elements, so none has to be added.

| Unit             | Today      | Type  | Strong against | Weak to      | Why it also makes sense in a fight          |
| ---------------- | ---------- | ----- | -------------- | ------------ | ------------------------------------------- |
| **Ember Dancer** | Melee      | Fire  | Wind Slinger   | Tide Spear   | Fast fighters run down fragile throwers     |
| **Wind Slinger** | Ranged     | Air   | Stone Bearer   | Ember Dancer | Throwers wear down a slow giant from afar   |
| **Stone Bearer** | Armored    | Earth | Tide Spear     | Wind Slinger | A thick hide survives a few heavy blows     |
| **Tide Spear**   | Anti-armor | Water | Ember Dancer   | Stone Bearer | A long spear stops weak fighters one by one |
| **Stormcaller**  | the same   | Air   | Stone Bearer   | Ember Dancer | Counts like any other Air unit              |

This is exactly today's circle, the other way round.

The names Melee, Ranged, Armored and Anti-armor no longer help. Use the names in the first column on screen. **(proposed)**

## Paying for lodges **(proposed)**

**One element founds a lodge. A second one transforms it.**

| Step        | You pay                                      | You get                                        |
| ----------- | -------------------------------------------- | ---------------------------------------------- |
| **Level 1** | The price, in the lodge's element            | The basic unit                                 |
| **Level 2** | The price, in **another element you choose** | Stronger units, with a gift from that element  |
| **Level 3** | The price in both elements                   | Stronger still, and the unit's own great trick |

| Lodge        | Element | Price |
| ------------ | ------- | ----- |
| Ember Dancer | Fire    | 60    |
| Wind Slinger | Air     | 120   |
| Stone Bearer | Earth   | 140   |
| Tide Spear   | Water   | 100   |

- For example, a Wind Slinger lodge costs 120 Air. Infusing it with Fire costs 120 Fire, and level 3 then costs 120 Air and 120 Fire.
- In total, a lodge costs as much as today.
- The choice of the second element is made once for each lodge and can't be changed.
- **A unit's type never changes.** An Ember Dancer infused with Water still loses to Water. The infusion only adds a gift.
- The Stormcaller keeps its price of 240 Air and 180 Fire, and has no levels.

This keeps openings simple, because one element is enough to start. It gets richer later: four lodges with three infusions each make twelve different units.

### Gifts of the elements

The same gift for every unit, so there are only four to learn. They fit the character each element already has.

| Infused with | Gift            | Effect                                         | Based on                                    |
| ------------ | --------------- | ---------------------------------------------- | ------------------------------------------- |
| **Fire**     | **Kindle**      | Hits burn for half their damage again over 3 s | The Ember Dancer's trick today              |
| **Water**    | **Wellspring**  | Heals 3% of its full health each second        | New, like the healing upgrade of a gatherer |
| **Earth**    | **Stone Skin**  | Takes 25% less damage from everything          | The Stone Bearer's trick today, but broader |
| **Air**      | **Twin Blades** | Each attack hits one more enemy                | The Wind Slinger's trick today              |

- A lodge can't be infused with its own element.
- Twin Blades adds to Riptide, so such a Tide Spear hits four enemies.
- Undertow is left out. It would be far too strong on units that attack quickly.

### Great tricks at level 3

These stay as they are, and don't depend on the infusion: **Last Blaze** (Ember Dancer), **Whirlwind** (Wind Slinger), **Living Wall** (Stone Bearer) and **Riptide** (Tide Spear).

## What this does to the economy

- **Where gatherers work is now your army.** Many on Fire means many Ember Dancers, and an enemy with Water punishes that.
- **Changing your mind has a price.** To answer the enemy, you need another element, so gatherers have to walk. Planning ahead avoids it.
- **A second element is a goal.** You see what your army lacks and gather towards it.
- **The enemy's pennants say more.** An Air pennant hints at Wind Slingers, so Ember Dancers may be a good answer.
- Gatherers, their upgrades, the great lodge, fortifying and Ascensions stay the same.

## On screen

- Each lodge in the building menu shows its element large, and which unit it is strong against and weak to.
- The wheel must be easy to look up, for example in the building menu.
- You can tell the type of every unit on the road at a glance, also the enemy's.
- At level 2, the pop-up shows the three infusions with their gifts. Afterwards, the lodge and its units show which one they have. The enemy sees it on the units only.
- A simple stand-in is enough for the test. Coloured art for each infusion comes later.

## Risks

- **Wind Slingers may not beat Stone Bearers yet.** With double damage, one Slinger needs about 27 seconds for a Bearer. The Bearer reaches it in about 7, and then needs about 8 to win. Slingers probably need more damage.
- **Whirlwind** pushes back the Ember Dancers that should beat Wind Slingers.
- **The circle may decide too much.** If guessing the first element wrong loses the match, lower the double damage.
- **Everyone may play the same opening.** Ember Dancers are the only lodge you can afford at once, and the first gatherer starts at Fire.
- **One best infusion.** Twin Blades and Stone Skin are the likeliest to be better than the rest.

## What the test should answer

1. Do you know what beats what without looking it up?
2. When the enemy surprises you, can you answer in time by moving gatherers?
3. Is choosing an infusion interesting, or is one always right?
4. Is a mixed army better than a single element, but not always?
5. Is it more fun than the version on `dev`?

## If it works

- Two units for each element, from cheap to expensive.
- An own look and trick for each infusion.
- Rare elements as units with two types, such as Lightning.
