# Ancient War v2: elements and tribes

This is the plan for the next big version. [DESIGN.md](DESIGN.md) describes the game as it is today, and each part moves there once it is built.

Items marked **(proposed)** are suggestions that haven't been agreed. Accept, change or delete them. All numbers are first guesses for the balance report to correct.

## Pitch

Two tribes fight over one valley, drawing power from fire, water, earth and air. You choose which elements to gather and how to combine them. Your few gatherers learn from their work and evolve, and what they become shapes your strategy. Common paths raise a dependable army. Strange ones, planned early, unlock rare powers that can turn the battle.

## Progress

**Built:** matches of about 10 minutes, gatherers who gain experience, evolve in a great lodge and fortify buildings, the first mixed upgrades with the Stormcaller, a hint of what the enemy pursues, four elements, recipes for today's units, gatherers that walk between sites, eight war plots, and the zoomed-out screen with separate war and gathering grounds. [DESIGN.md](DESIGN.md) now describes these.

**Still planned:**

| Today                           | v2                                                         |
| ------------------------------- | ---------------------------------------------------------- |
| Medieval castles and soldiers   | Elemental tribes in a fantasy world                        |
| Four basic elements             | Rare elements to unlock as well                            |
| Mixed upgrades for Fire and Air | Something unique for every pair of elements                |
| Buildings only produce units    | Some buildings affect the fighting on the road beside them |

**What stays:** one road, units that march and fight alone, few and unhurried decisions, a champion for each player, shared moments where the match stops for a choice, and hidden enemy plans.

## Elements

The four basic elements and their recipes are in [DESIGN.md](DESIGN.md#economy). Each one is an ingredient of exactly two units, so none is useless and no single element is enough.

**All recipes are visible from the start. (proposed)** This includes rare ones. Winning should come from planning, not from having looked up a secret.

### Rare elements

Rare elements are fusions of two basic ones. A gatherer with enough experience in both could learn to gather one. They come after the [test version](#test-version-proposed) of evolving gatherers.

| Rare element | Fusion of       | Suggested character          |
| ------------ | --------------- | ---------------------------- |
| Lightning    | Fire and Air    | Sudden damage to many units  |
| Growth       | Earth and Water | Healing, and units that last |
| Magma        | Fire and Earth  | Slow, crushing force         |
| Ice          | Water and Air   | Slowing the enemy            |
| Steam        | Fire and Water  | Hiding and confusion         |
| Sand         | Earth and Air   | Speed and wearing down       |

Start with **Lightning and Growth**. Together they use all four basic elements, and they reward opposite plans. **(proposed)**

**Not decided: how a rare element is gathered.** Some options:

- **Shards:** one every 20 seconds or so. Recipes cost one to three, so you count stones and not a sixth number.
- **A steady stream:** like a basic element, but slower.
- **The gatherer is the resource:** nothing is gathered. A rare recipe uses up the gatherer instead.

### First rare units and upgrades **(proposed)**

The Stormcaller comes first, in the test version, where it costs only basic elements. The recipes below are for when rare elements exist.

| Name        | Kind    | Recipe                  | What it does                                              |
| ----------- | ------- | ----------------------- | --------------------------------------------------------- |
| Stormcaller | Unit    | 100 Lightning, 100 Air  | Slow attacks that jump between several enemies            |
| Grove Giant | Unit    | 100 Growth, 150 Earth   | Very tough, and heals the units around it                 |
| Storm Heart | Upgrade | 75 Lightning, 100 Water | Your ranged units attack faster for the rest of the match |

Storm Heart needs Water, which a Lightning plan otherwise neglects. Awkward recipes like this are where unusual strategies come from.

### Example strategies

These show the variety to aim for. If only one is ever worth playing, the system has failed.

- **Wildfire:** almost all Fire and some Earth. Many cheap melee units, and a win before rare powers arrive.
- **Stone and spring:** Earth and Water. Hold with armored units, then train a gatherer in both for a Grove Giant.
- **Storm chaser:** Air and Fire. Survive with ranged units while a gatherer learns both, then unlock the Stormcaller.
- **Four winds:** an even spread. Never the strongest, but can counter anything.

## Ascensions

Built, and described in [DESIGN.md](DESIGN.md#ascensions). They replaced Favor, Shrines and champion upgrades. Still to come:

- A cinematic behind the choices.
- Better ideas for the wild cards, which are simple bonuses for now.

## Gatherers who evolve

**This is the heart of v2.** You raise a few gatherers, and what they become is your strategy. Waiting for a stronger evolution is the gamble: more later, but nothing until then.

### What is agreed

- Gatherers are few, and each one matters. You start with one and can have five at most. Each has its own experience with each element, and gets better at what it gathers.
- A gatherer shows when it is ready to evolve. You then send it to one special lodge, which stands in your village from the start and evolves one gatherer at a time.
- The lodge offers two upgrades for now: one for the economy and one for the army. Both depend on what the gatherer collected.
- An upgrade stays in effect whatever the gatherer does next. It can then fortify a building or go back to gathering.
- The long-term aim is something unique for every possible evolution. We start with a simplified version to test.
- The enemy gets a hint of what you are pursuing, not the exact plan.
- The risk comes from lost income, choices that can't be undone and, later, danger to gatherers.
- It is designed for a match of about 10 minutes.

### Test version **(proposed)**

The smallest version that can tell us whether raising gatherers is fun. All numbers are starting points to change in testing mode.

All of it is built, and described in [DESIGN.md](DESIGN.md#gatherers): training, evolving, fortifying, the Stormcaller, and what the enemy sees.

**Left out for now:** the wild site, rare elements, other mixed upgrades, scouting and heroes. See [Later](#later).

### What the test should answer

1. Is it exciting to see a gatherer become ready, and is the choice hard?
2. Does anyone wait for the mixed upgrade, and does it win sometimes, but not always?
3. Can an early attack punish a player who waits?
4. Do players take different upgrades, or always the same ones in the same order?
5. Is it still calm? Moving gatherers should never feel like a chore.
6. Is fortifying worth the lost income?

The balance report has a scripted opponent for each of three plans: evolve early for the army, evolve early for the economy, and wait for the Stormcaller. You play against one of them at random.

## Lodges that grow

Playtests showed that spending is not interesting enough yet. Openings are slow, the road is flooded at the end, and the units feel alike. Every normal lodge sends out one unit every 16 seconds whatever it costs, and 80% of automated players fill all eight plots, half of them by about 6:00. After that, elements have little use.

### What is agreed

- **Lodges have levels.** You start with cheap units early, and upgrade their lodges during the match. A late battle should have cooler, more powerful units, not only more of them.
- Each level makes the units stronger and adds a new trick.
- Levels are a single line for now. Later, each one offers two choices.
- The four units become more different from each other: in reach, pace, toughness and movement.
- The eight plots stay equal for now, until it is clearer what they should become.
- Levels and distinct units are built and playtested before any new kind of building.

### Levels **(proposed)**

- There are three levels. Level 1 costs the recipe, level 2 costs the recipe again, and level 3 costs twice the recipe.
- Each level multiplies a unit's health and damage by 1.4. A unit is then worth about twice as much at level 2, and four times as much at level 3.
- So an element buys about as much strength in a new lodge as in a level. New lodges give variety and more units. Levels give tricks and save plots.
- Upgrading takes effect at once. The unit in progress comes out at the new level, and units already on the road keep theirs.
- Selling returns half of everything paid. The Earth upgrade that makes buildings cheaper also applies to levels. Fortifying works as before.
- The enemy can tell a unit's level by its look, but doesn't see your lodges.
- The Stormcaller has no levels yet.

### Units at level 1 **(proposed)**

| Unit         | Recipe             | One every | Character                                     |
| ------------ | ------------------ | --------- | --------------------------------------------- |
| Ember Dancer | 40 Fire, 20 Earth  | 12 s      | Fastest and weakest. Affordable at the start  |
| Wind Slinger | 80 Air, 40 Fire    | 16 s      | Fragile. Reaches 16% of the road, up from 10% |
| Tide Spear   | 60 Water, 40 Air   | 16 s      | One heavy hit every 3 s                       |
| Stone Bearer | 90 Earth, 50 Water | 24 s      | Slowest, about 350 health, low damage         |

Each unit still counters the same one, for double damage.

### Tricks **(proposed)**

A unit at level 3 has both of its tricks.

| Unit         | Level 2                                                           | Level 3                                                                          |
| ------------ | ----------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Ember Dancer | **Kindle:** hits burn for half their damage again over 3 s        | **Last Blaze:** explodes when it falls, for 3 times its damage to enemies nearby |
| Wind Slinger | **Twin Blades:** hits the two closest enemies                     | **Whirlwind:** every fourth throw pushes its targets back by 2% of the road      |
| Stone Bearer | **Stone Skin:** takes half damage from units that count as ranged | **Living Wall:** your other units nearby take 25% less damage                    |
| Tide Spear   | **Undertow:** each hit adds 4% of the target's full health        | **Riptide:** hits the three closest enemies                                      |

- "Nearby" is 5% of the road in both directions.
- Burning doesn't stack: a new hit starts it again if it is at least as strong. Several Living Walls don't stack either.
- Undertow also works on champions, but not on bases.
- Whirlwind doesn't move champions.

### What the test should answer about lodges

1. Is there something worth buying in the first minute, and still at 8:00?
2. Do players choose between a new lodge and a level, or is one always right?
3. Can you tell the units and their levels apart without reading?
4. Is a late battle more impressive, and not just more crowded?
5. Do counters still matter without deciding everything?

## Screen

The zoomed-out screen and the great lodge are built.

- **Zooming out has a limit.** On a phone the game is about half size, so text stays at 24 game pixels or more and tap areas at 88 or more. Pictures can shrink, but their tap areas can't.
- **The view stays fixed. (proposed)** If this gets too crowded, the next option is a land wider than the screen that you drag. That brings back the problem of missing the battle while looking elsewhere.

### Gatherers at work

- Small characters walk to a site, gather, and carry a glowing piece of the element back to the village.
- You can tell how much is invested in each element by looking at how busy its site is.
- Each element has its own motion: scooping embers, drawing water, lifting stones, catching wind in cloth.
- The animation is only for show. Income stays steady. Only a move to another site takes time, always 5 seconds.
- Each one must be recognisable, because you decide its path. Ready ones glow, and evolved ones look different.
- They can't be attacked for now.

### Buildings that affect combat

Besides unit buildings, war plots can hold structures that affect the stretch of road beside them. This would make the choice of plot matter. **(proposed)** These wait until it is decided [what plots should become](#ideas-to-come-back-to).

| Name          | Recipe             | Effect on the road beside it         |
| ------------- | ------------------ | ------------------------------------ |
| Ember Brazier | 75 Fire, 50 Air    | Your units hit harder                |
| Healing Pool  | 75 Water, 50 Earth | Your units slowly heal               |
| Stone Ward    | 100 Earth, 25 Fire | Enemy units take damage as they pass |
| Wind Banners  | 75 Air, 25 Water   | Your units march faster              |

Near your village they defend. Across the river they help you attack, but only while you hold that ground.

## Theme and art

**Direction:** a cartoon tribal fantasy, in a world where people live with the elements and shape them in battle. Lively villages, hand-made things, bold patterns, and elemental power as the brightest thing on screen.

- **Cartoon with an edge.** The warmth, charm and rounded, expressive shapes of _Moana_'s villages, but tougher. The villages can be charming. The warriors should look dangerous.
- **About PG-13.** Fierce, intense fights with real impact. **(proposed)** No gore: fallen warriors burst into their elements.

- **Inspired by, not copied from.** _Avatar: The Last Airbender_ is a reference for fluid, elemental action, and _Moana_ for charm and village life. Our names, symbols, characters and nations must be our own.
- **Invented tribes.** We create our own patterns, masks and stories. We don't borrow sacred symbols, tattoos or dress from real peoples. _Moana_ draws on real Pacific cultures, so take its mood, not its patterns.

### What replaces what

| Today                   | v2                                                         |
| ----------------------- | ---------------------------------------------------------- |
| Castle                  | A village around a great carved stone that holds its power |
| Huts                    | Hide and timber lodges, marked with the element they use   |
| Farm and mine           | The gathering sites                                        |
| Plank bridge            | Rope and timber bridge                                     |
| Swords and metal armour | Wood, bone, stone, hide and woven cloth                    |
| Champion in gold        | A chosen warrior with a mask and elemental power           |

| Role       | Character **(proposed)**                                         |
| ---------- | ---------------------------------------------------------------- |
| Melee      | **Ember Dancer:** two burning clubs, always leaning in           |
| Ranged     | **Wind Slinger:** throws spinning blades of air                  |
| Armored    | **Stone Bearer:** broad, wearing slabs of rock                   |
| Anti-armor | **Tide Spear:** a long spear with a tip of rushing water         |
| Champion   | **Chosen:** taller than everyone, masked, with all four elements |

### Recipes decide how things look

**Everything looks like what it was made from.** A ranged unit made of 100 Air and 50 Fire is about two thirds Air and one third Fire, in both colour and theme. The same goes for buildings, upgrades and effects.

- The main element shapes the body, the outline and the way it moves. The second shows in the weapon, the trim and the sparks of an attack.
- The share is approximate. It should be right at a glance, not measured.
- Element colours belong to elements only: orange Fire, blue Water, green Earth, pale Air. Each also has its own symbol and motion, so nobody has to rely on colour.
- **Colour no longer shows the player.** Both sides can have the same units, so sides differ by the direction they face, the ring at their feet and their health bars. **(proposed)** The effects lab tries a smooth pale ring against a jagged pink one.
- Each unit type must still be recognisable as a black silhouette.

### Visual effects come first

The rules are simple, so spectacle carries much of the fun. **Effects are the most impressive part of the presentation, and the rest of the art adapts to them.** The mosaic style is being replaced by the cartoon one.

- Effects need darkness to shine. A valley at dusk suits them better than today's bright one. **(proposed)**
- Bigger moments get bigger effects: a basic attack is a spark, a rare power takes over the screen. If everything is spectacular, nothing is.
- The battle must stay readable. You should always see who is winning.
- A calmer setting, for comfort and slower phones. No rapid flashing, which can cause seizures.

[VISUALS.md](VISUALS.md) has the details and the plan for this work.

## Main risks

- **Evolutions may come too late.** The first Stormcaller building can't open before about 3:50, so this depends on [longer matches](#later).
- **Too much to manage.** Up to five gatherers, each with its own experience, could still become busywork.
- **Too much to read.** Four elements and a rare one make five numbers on a phone, so the rare one stays hidden until it is unlocked.
- **Snowballing.** Gatherers who work faster also pay for more gatherers. That is why the speed bonus is small and upgrades don't stack, but the balance report must track it. Comebacks are already down to about 10% of automated matches.
- **One best recipe.** More choices also mean more chances that one is clearly best, or that one order of evolutions always is.
- **A flooded road.** Cheaper lodges may fill all eight plots sooner, and the road with them. If levels don't draw enough elements away, try fewer plots or slower lodges.
- **Too many tricks.** Eight new tricks may be too much to read in a crowd. Each needs an effect you recognise at once.
- **Stalemate.** Units that push back or protect others may freeze the front line.
- **Balance testing.** The scripted opponents can only judge strategies they know, so each new recipe or evolution needs an opponent that plays it.

One problem of today's version should improve further: elements pile up unspent once all eight plots are full. Levels for lodges should give them a use.

## Build order **(proposed)**

Each step is playable and gets its own patch notes.

1. **Four elements and the new screen.** Done.
2. **Style mockups:** units, a lodge and a gathering site. No game code. The art session is working on these.
3. **Animated gatherers.**
4. **New art and effects:** units, champion, village, lodges, land and attacks. A separate session works on this at the same time, starting from the effects lab.
5. **Done: evolving gatherers.** The [test version](#test-version-proposed), with matches of about 10 minutes.
6. **Done: [Ascensions](#ascensions).** Built in the middle of step 5: after the great lodge and its eight upgrades, and before the enemy's hint and fortifying.
7. **Lodges that grow:** [levels and distinct units](#lodges-that-grow). This is next for the gameplay session.
8. **New kinds of buildings:** for defence and the economy, once it is decided what plots should become.
9. **More to discover:** rare elements, Growth, more evolutions, and structures that affect the road.

Step 5 tests the main idea, that unusual plans are fun and can win. We should learn that from one mixed evolution before designing six.

## Later

Agreed, but not part of the next steps:

- [ ] **Longer formats: 10, 20 and 30 minutes.** The game should be more fun with time to build towards meaningful upgrades. This needs more than a longer clock: most automated matches end with a destroyed base well before five minutes, so defence, costs and the shared ability choices must also scale with the format.
- [ ] **More evolutions.** Something unique for every pair of elements, and fortifying effects that depend on who does it.
- [ ] **Two choices for each level of a lodge,** so that players combine upgrades in their own way.
- [ ] **More units, from very cheap to very expensive.** You then choose between many small ones and saving up for a big one.
- [ ] **A skill tree within a match,** which unlocks new units and buildings. It could start with level 3 needing a gatherer who has learned the lodge's main element.
- [ ] **Buildings that don't send out units,** for defence and the economy, with a new menu for building. Tabs could separate units, economy and defence.
- [ ] **How units are bought.** Buildings that send out units show the idea well for now. Paying for units directly could come back later.
- [ ] **Choosing or customising a tribe.** For now, both tribes have the same units and upgrades. Later, players could pick or shape their tribe, which changes the upgrades they can get.
- [ ] **A champion tied to an element.** The champion stays neutral until the theme and mechanics are more settled.

### Ideas to come back to

Liked, but not agreed or designed yet:

- **Recovering from mistakes.** Moving evolved gatherers freely is a first step.
- **An Ascension choice that depends on how you played.** It comes from the element you gathered most since the last Ascension, or the next most if you already have its ability. The screen shows beforehand which one is coming.
  - _Wildfire_ (Fire, passive): the champion's attacks also hit enemies near the target.
  - _Tidewave_ (Water, active): pushes nearby enemies back.
  - _Stoneskin_ (Earth, active): nearby units take half damage for 5 seconds.
  - _Tailwind_ (Air, passive): the champion marches and attacks faster.
- **A wild site** by the river, where gatherers learn faster but can be attacked. Home stays safe.
- **More roles for evolved gatherers:** march as a hero, teach others, become an elder who helps the whole village, or scout the enemy's buildings.
- **Other ways to unlock things:** fusing two buildings, giving up an element for the whole match, protecting a slow ritual, or a deed in battle.

Ideas for **plots and new buildings**:

- **Two kinds of plots.** Village plots near your castle hold lodges and economy buildings. Road posts hold structures that affect the road beside them, so only there does the position matter.
- **Units that join the road beside their lodge.** Plots further forward would then need a real risk.
- **Watchtower:** attacks enemies who come near. It and other structures could go quiet while the enemy has pushed past them.
- **Drying Racks:** all gatherers bring in a little more, but it takes a lodge's place. Careful: one extra gatherer already wins 86% of even matches.
- **Trading Post:** slowly turns the element you have most of into the one you have least of.
- **Bonuses for groups** of the same unit, first for Ember Dancers.

Ideas for **comebacks and tension**, set aside for later:

- **Shared events**
  - _The river wakes:_ an announced spirit at the bridge attacks both sides, and the final blow earns a prize.
  - _Changing winds:_ every minute the valley strengthens one element's units. The next two are always shown.
  - _The secret offering:_ the match stops and both players secretly offer elements. The higher offer wins a boon, and both are spent.
  - _Nightfall:_ all units do more damage in the last 90 seconds.
- **Help when behind.** Choose only one, or being behind becomes the best plan.
  - _Last stand:_ once per player, when a base first drops below half health, enemies are pushed back to the river.
  - _Long supply lines:_ units weaken the further they are from home.
  - _Embers of the fallen:_ lost units return a little of their elements.
  - _Ancestors' anger:_ Favor comes faster while the enemy is on your half.
- **More to decide late**
  - _The great work:_ a huge visible project that nearly wins the match when finished.
  - _Burn the village:_ sacrifice a building for a burst of its units.
  - _Stances:_ tell the army to hold, push or guard, with a long cooldown.

## Questions for you

1. **First longer format:** the test version uses 10 minutes for every match. Once it works, should a 5-minute match come back beside it?
