# Experiment: elements that beat each other

A version of the game to test on the branch `feature/element-wheel`. If it is fun, it replaces the unit counters and the recipes in [DESIGN.md](DESIGN.md). If not, we drop the branch.

Items marked **(proposed)** are suggestions that haven't been agreed. All numbers are first guesses.

**Built so far:** everything except choosing the infusion. For now, each lodge has a fixed second element: Earth for Ember Dancers, Air for Tide Spears, Fire for Wind Slingers and Water for Stone Bearers. [Changed numbers](#changed-numbers) lists what the balance report made us change.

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

## Income and the opening

Agreed:

- **All four elements come in slowly by themselves,** even where nobody gathers. A gatherer adds to that.
- You start with the same amount of each element.
- A level 1 lodge costs the same number for every type, so no element is the obvious first choice.

**(proposed)**

- Each element brings in **0.5 per second** by itself. A gatherer adds 2 per second, as today.
- You start with **60 of each**, and a level 1 lodge costs **100**. You can't afford any lodge at once, on purpose: with 100 of each, you could build all four in the first second.
- **You choose where your first gatherer starts.** It waits beside the sites until you send it, and its first walk takes no time.
- With the gatherer, your first lodge is ready to buy after 16 seconds. Without one, an element takes 80 seconds. So your first decision is which element to open with, and all four are equally fast.
- What comes in by itself gives no experience, and upgrades of gatherers don't change it.

## Paying for lodges **(proposed)**

**One element founds a lodge. A second one transforms it.**

| Step        | You pay                                      | You get                                        |
| ----------- | -------------------------------------------- | ---------------------------------------------- |
| **Level 1** | The price, in the lodge's element            | The basic unit                                 |
| **Level 2** | The price, in **another element you choose** | Stronger units, with a gift from that element  |
| **Level 3** | The price in both elements                   | Stronger still, and the unit's own great trick |

| Lodge        | Element | Price | One every | Today |
| ------------ | ------- | ----- | --------- | ----- |
| Ember Dancer | Fire    | 100   | 11 s      | 18 s  |
| Tide Spear   | Water   | 100   | 24 s      | 24 s  |
| Wind Slinger | Air     | 100   | 32 s      | 24 s  |
| Stone Bearer | Earth   | 100   | 24 s      | 36 s  |

- All prices are the same, so the units have to be worth the same another way. Weak units come often and strong ones rarely.
- For example, a Wind Slinger lodge costs 100 Air. Infusing it with Fire costs 100 Fire, and level 3 then costs 100 Air and 100 Fire.
- In total, a lodge with all three levels costs 400.
- The choice of the second element is made once for each lodge and can't be changed.
- **A unit's type never changes.** An Ember Dancer infused with Water still loses to Water. The infusion only adds a gift.
- The Stormcaller keeps its price of 240 Air and 180 Fire, and has no levels.

This keeps openings simple, because one element is enough to start. It gets richer later: four lodges with three infusions each make twelve different units.

### Gifts of the elements

The same gift for every unit, so there are only four to learn. They fit the character each element already has.

| Infused with | Gift            | Effect                                                                             | Based on                                    |
| ------------ | --------------- | ---------------------------------------------------------------------------------- | ------------------------------------------- |
| **Fire**     | **Kindle**      | Hits burn for half their damage again over 3 s                                     | The Ember Dancer's trick today              |
| **Water**    | **Wellspring**  | Heals 3% of its full health each second                                            | New, like the healing upgrade of a gatherer |
| **Earth**    | **Stone Skin**  | Takes 25% less damage from everything, also from burning, explosions and abilities | The Stone Bearer's trick today, but broader |
| **Air**      | **Twin Blades** | Each attack hits one more enemy                                                    | The Wind Slinger's trick today              |

- A lodge can't be infused with its own element.
- Twin Blades adds to Riptide, so such a Tide Spear hits four enemies.
- Undertow is left out. It would be far too strong on units that attack quickly.

### Great tricks at level 3

These stay as they are, and don't depend on the infusion: **Last Blaze** (Ember Dancer), **Whirlwind** (Wind Slinger), **Living Wall** (Stone Bearer) and **Riptide** (Tide Spear).

## Changed numbers

The first guesses and the units on `dev`, next to what the test uses now:

| What         | Before                            | Now                               | Why                                                                      |
| ------------ | --------------------------------- | --------------------------------- | ------------------------------------------------------------------------ |
| Ember Dancer | 85 health                         | 60 health                         | One heavy hit of a Tide Spear should be enough                           |
| Wind Slinger | 7 damage, every 29 s              | 11 damage, every 32 s             | One alone lost to the Stone Bearer it should beat                        |
| Stone Bearer | 350 health, 10 damage, every 50 s | 240 health, 12 damage, every 24 s | Lost to Tide Spears in groups, and to almost everything in whole matches |
| Last Blaze   | 300% of its damage                | 150%                              | Dancers come so often that their explosions beat the Tide Spears         |
| Harvest      | 30 of each                        | 25 of each                        | With 30, three more lodges at 0:20 won almost every match                |
| Base health  | 15,000                            | 28,000                            | Matches ended too early                                                  |

## What this does to the economy

- **Where gatherers work is now your army.** Many on Fire means many Ember Dancers, and an enemy with Water punishes that.
- **Changing your mind has a price.** To answer the enemy, you need another element, so gatherers have to walk. Planning ahead avoids it. What comes in by itself pays for a slow answer, but not for a quick one.
- **A second element is a goal.** You see what your army lacks and gather towards it.
- **Nobody is ever stuck.** Even with your only gatherer in the great lodge, something still comes in. This also helps whoever is behind.
- **The enemy's pennants say more.** An Air pennant hints at Wind Slingers, so Ember Dancers may be a good answer.
- Gatherers, their upgrades, the great lodge, fortifying and Ascensions stay the same.

## On screen

- Each lodge in the building menu shows its element large, and which unit it is strong against and weak to.
- The wheel must be easy to look up, for example in the building menu.
- You can tell the type of every unit on the road at a glance, also the enemy's.
- At level 2, the pop-up shows the three infusions with their gifts. Afterwards, the lodge and its units show which one they have. The enemy sees it on the units only.
- A simple stand-in is enough for the test. Coloured art for each infusion comes later.

## Risks

- **One Wind Slinger loses to one Stone Bearer from level 2 on,** because Wellspring heals the Bearer. Groups still win.
- **Whirlwind** pushes back the Ember Dancers that should beat Wind Slingers.
- **The circle may decide too much.** If guessing the first element wrong loses the match, lower the double damage.
- **Everyone may play the same opening.** All four elements are now equally fast, but one may still win more often.
- **Income by itself may make gathering matter less.** At 0.5 per second, all four together bring in as much as one gatherer. If everyone ends up with one lodge of each type, lower it.
- **One best infusion.** Twin Blades and Stone Skin are the likeliest to be better than the rest.

## What the test should answer

1. Does the first gatherer feel like a real choice, and do you open differently from match to match?
2. Do you know what beats what without looking it up?
3. When the enemy surprises you, can you answer in time by moving gatherers?
4. Is choosing an infusion interesting, or is one always right?
5. Is a mixed army better than a single element, but not always?
6. Is it more fun than the version on `dev`?

## If it works

- Two units for each element, from cheap to expensive.
- An own look and trick for each infusion.
- Rare elements as units with two types, such as Lightning.
