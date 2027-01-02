# Experiment: every building can be infused

**Played and kept on 1 January 2027.** [DESIGN.md](../DESIGN.md#infusions) has the rules as they are today.

Before it, only the four basic lodges could be infused with a second element. This experiment opens that choice to almost every building, and replaces the gifts with ones that change how a unit is used. The rules and the opponent are built, see [what was built](#what-was-built). [SPRINT-0.8.md](../SPRINT-0.8.md) says who builds what.

**Agreed on 1 January 2027:** the rule, the four gifts, and who gets them. All numbers are first guesses, and details marked **(proposed)** can change.

## Why

- **Late in a match, there is too little to spend elements on.** All plots are full, and most buildings can't be improved.
- **Special lodges fall behind,** because they have no levels. The [roadmap](../ROADMAP.md#after-version-07) has the measurements.
- **The owner finds infusions really interesting:** you spend an element, and get something that fits it.

**This is a success if** players use the same unit for different jobs, depending on its infusion and their strategy. An infusion may lean into a strength, cover a weakness, or give a unit a new job.

## What makes infusions good

From the owner:

- **An element always does the same thing.** Fire always burns, whoever gets it. So there is one thing to learn, not one for each building.
- **Finding a good pair feels like your own discovery.** Wind Slingers stand far back and are rarely hit, so healing matters less to them, but burning works just as well. Noticing that feels smart.

So **the game never says which pair is best.** It only says what a gift does.

## Words

- **Infusion:** what you buy. You infuse a building with an element.
- **Gift:** what a unit gets from it.
- **Ember:** one step of burning on an enemy.

## The rule

- **Every building can be infused once,** for 100 of one of the other three elements. Only the Stormcaller's lodge can't, because Stormcallers already win more than they should.
- It can't be changed afterwards. Swapping the building away counts what you paid, as always.
- **What the building does decides who gets it:**

| The building  | Who gets it                     | Buildings                                                               |
| ------------- | ------------------------------- | ----------------------------------------------------------------------- |
| **Sends out** | Those fighters                  | Basic and special lodges, War Drums, Mirror Pool, Beast Nest, Sky Sling |
| **Helps**     | Your units, while they are near | Healing Pool                                                            |
| **Strikes**   | The strike itself               | Watchfire, Sleeping Giant, Thunderhead                                  |

- For lodges, the infusion is **level 2,** as today. Special lodges now have that level too, with the same extra health and damage. They have no level 3 yet.

## The four gifts

Each cares about **how a unit fights,** so that it can change what the unit is for.

| Element   | Gift           | What it does                                                                 | It likes                           | It is wasted on                       |
| --------- | -------------- | ---------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------- |
| **Fire**  | **Embers**     | Each hit leaves an ember. The more embers on one enemy, the hotter they burn | Many quick hits on one tough enemy | Slow hitters, and crowds of weak ones |
| **Water** | **Wellspring** | Heals 4% of full health each second                                          | Lots of health                     | Whoever falls in two hits             |
| **Air**   | **Gust**       | Attacks 80% faster for the first 3 seconds of a fight                        | Striking first, and short fights   | Whoever stands and holds              |
| **Earth** | **Rooted**     | The longer it stands and fights, the less damage it takes. Walking ends it   | Holding a place                    | Whoever keeps moving                  |

Gust wins the start of a fight, and Rooted the end. Neither needs a penalty. They replace Twin Blades and Stone Skin, and Embers replace Kindle, also for basic lodges.

### Embers

- **Every hit leaves the same ember,** whoever it came from. So weak but quick units burn as well as strong ones.
- **They ramp up.** At most five on one enemy, shared by everyone who attacks it:

| Embers            | 1   | 2   | 3   | 4   | 5   |
| ----------------- | --- | --- | --- | --- | --- |
| Damage per second | 2   | 5   | 9   | 14  | 20  |

- All go out together if no new one arrives for 4 seconds. That is long enough for Tide Spears and Moss Rams, who hit every 3 seconds.
- Embers from level 3 burn 1.4 times as hot. The hottest one decides for the whole pile. **(proposed)**
- They ignore the wheel. Rooted and Living Wall protect against them.
- Castles burn too, or Moss Rams would gain nothing from Fire. **(proposed)**
- A hit on several enemies leaves one ember on each.

### Gust

- It starts with the first attack of a fight.
- A new fight begins once nobody has been within reach for 3 seconds. The pause between two slow attacks is not the end of a fight.
- Attacking a castle counts as a fight.

### Rooted

- After one second of fighting in one place it takes 8% less damage, and 8% less with each further second, up to 48% after 6 seconds.
- **Walking or being thrown back ends it at once.** So whoever throws enemies back is the answer to it.
- Attacking a castle counts as standing.

### Wellspring

- 4% each second. A beast heals only a fifth of that share, like with every other effect that counts in full health.

### Two gifts on one unit

- The same gift twice doesn't add up.
- A unit gets one gift from its own lodge. A second can come from War Drums, a Mirror Pool, a Healing Pool, a Sky Sling, a Spirit Healer or the card True Nature. So **the strongest pairs need a plan,** and not only a purchase.
- True Nature gives the new gift of the unit's own element.

## What this does to units

Examples of what players may find. **The game never shows this list.**

| Unit             | Leans into a strength                 | Covers a weakness             | Gets a new job                                        |
| ---------------- | ------------------------------------- | ----------------------------- | ----------------------------------------------------- |
| **Ember Dancer** | Air: a fierce charge                  | Water: lasts longer           | Earth: charges in, then holds the line                |
| **Wind Slinger** | Fire: a steady stream of embers       | Earth: survives Hawk Riders   |                                                       |
| **Stone Bearer** | Water: almost impossible to wear down |                               | Fire: a wall that burns whatever stays in front of it |
| **Tide Spear**   | Air: two heavy blows at the start     |                               | Earth: a second front line                            |
| **Ash Hounds**   | Air: a deadly first bite              |                               | Earth: pins the enemy down                            |
| **Hawk Riders**  | Fire: sets the back line alight       | Water: lasts longer behind it | Earth: lands and refuses to leave                     |
| **Moss Rams**    | Air: a burst against the castle       | Water: heals on its long walk |                                                       |

**Spirit Healers don't fight, so they pass their gift on** to whomever they heal, for 4 seconds.

Some pairs are poor, such as a Tide Spear with Fire. That is intended: without them there would be nothing clever to find. But no pair does nothing.

## Every other building

A dash marks the building's own element, which it can't take.

| Building           | Fire                              | Water                              | Earth                      | Air                                   |
| ------------------ | --------------------------------- | ---------------------------------- | -------------------------- | ------------------------------------- |
| **War Drums**      | The extra units get Embers        | They get Wellspring                | –                          | They get Gust                         |
| **Mirror Pool**    | The copy gets Embers              | –                                  | It gets Rooted             | It gets Gust                          |
| **Beast Nest**     | –                                 | The beast gets Wellspring          | It gets Rooted             | It gets Gust                          |
| **Sky Sling**      | Embers for 10 s after landing     | Wellspring for 10 s                | Rooted for 10 s            | –                                     |
| **Healing Pool**   | Your units nearby get Embers      | –                                  | They get Rooted            | They get Gust                         |
| **Watchfire**      | –                                 | It also heals your units nearby    | Burnt enemies walk slower  | Every 5 s, a gust throws enemies back |
| **Sleeping Giant** | Each blow leaves three embers     | Each blow heals your units nearby  | –                          | Blows throw enemies twice as far      |
| **Thunderhead**    | Its lightning leaves three embers | It rains on your army and heals it | Struck enemies walk slower | –                                     |

First numbers **(proposed)**:

- **Extra units and copies** keep the gift of their lodge, and this one comes on top.
- **Watchfire:** heals 1% of full health each second. Enemies it burns walk 40% slower. Its gust throws them back by 3% of the road.
- **Sleeping Giant:** each blow heals 10% of full health.
- **Thunderhead:** heals 20% of full health, once for each unit it passes. Enemies it strikes walk half as fast for 6 seconds.
- Champions and beasts are neither slowed nor thrown. Healing in shares does a fifth to them.

## Strategies to look for

| Strategy           | Built from                                                 | Wind Slingers take | Stone Bearers take |
| ------------------ | ---------------------------------------------------------- | ------------------ | ------------------ |
| **Wildfire**       | Quick units, Burning Drums, a Healing Pool with Fire       | Fire               | Fire               |
| **Mountain**       | Thick Hides, Walking Mountain, Living Wall, Spirit Healers | Earth              | Water              |
| **Lightning rush** | Tailwind, Bloodlust, Ash Hounds with Air, a Sky Sling      | Fire               | Air                |

Thick Hides and Walking Mountain make Water better, because it heals a share of full health. Burning Drums and War Drums bring more hits for Embers, and fresh units with a new Gust.

**Each has an answer:** embers are wasted on packs of Ash Hounds, throwing enemies back ends Rooted, and a front line that lasts outlives a Gust.

## What the test should answer

1. Which pair felt like your own discovery?
2. Did the same unit do different jobs in two of your matches?
3. Could you see on the road who burns, who is rooted and who has a Gust?
4. Did you always take the same infusion for a unit? Then the others are too weak.
5. Was a special lodge worth keeping until the end?
6. Did infusing other buildings change how you used them, or only make them stronger?

## Known risks

- **More to read on the road.** Embers, stone and gusts must be seen without reading, also in a crowd.
- **Embers are shared by everyone,** so a large army of Fire units may waste most of its hits. Watch whether a second Fire lodge still feels good.
- **Two gifts on one unit** could be too strong, especially with War Drums.
- **Longer fights.** Rooted, Wellspring and healing buildings all add to them.
- **It doesn't use up all elements.** Players end a match with more than 550 of them. The ritual circle is the better answer to that.

## Later

- **Level 3 for special lodges,** with one great trick for each of the four units.
- **The Stormcaller,** once it no longer wins too often.

## What was built

The rules are as described above. Where this document left something open, the simplest answer was chosen **(proposed)**:

- Several Sky Slings each lend their own gift. A Mirror Pool's gift replaces a second gift that the copied unit had.
- Units that rise again with Return of the Tide are fresh, so they have a new Gust.
- Watchfire, Sleeping Giant and Thunderhead also heal champions and beasts, by a fifth. A Healing Pool still ignores them.
- A Watchfire slows only the enemy it burns, but its gust throws back everyone nearby. If two things slow a unit, the stronger one counts.
- Opponents choose with some luck. What suits the building or their playstyle is more likely.

**Measured,** with 50 matches for each pair of infusions: three lodges of one unit at level 2, in three surroundings. Nobody buys anything.

| Unit          | Alone | Holding the line | Attacking     |
| ------------- | ----- | ---------------- | ------------- |
| Ember Dancer  | Air   | Earth or Water   | Air           |
| Wind Slinger  | Fire  | Fire             | Earth         |
| Stone Bearer  | Water | No difference    | Water         |
| Tide Spear    | Even  | Earth            | Air           |
| Ash Hounds    | Air   | Earth            | Water         |
| Hawk Riders   | Water | Earth            | Fire, by luck |
| Moss Rams     | Fire  | Fire             | Air           |
| Spirit Healer | Even  | No difference    | Earth         |

- **Six of eight units have at least two good infusions,** and no element is the best for more than half.
- **The Stone Bearer always wants Water, and the Spirit Healer Earth.** Less healing, hotter embers and a shorter time for passed gifts don't change that. Only embers twice as hot would, and then Fire is probably too good for everyone.
- **Special lodges still fall behind late.** Against two more basic lodges at level 3, Spirit Healers now win 100% with Earth, 74% with Fire and 22% with Air. Ash Hounds win 0 to 5%, and Hawk Riders and Moss Rams never. Two basic lodges at level 2 win 14%. These three units would need about twice the health and damage, which is too much early in a match. A level 3 for them is the better answer.
